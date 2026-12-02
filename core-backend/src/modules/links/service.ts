import { prisma } from "../db/prisma";
import type { Link, Tag, LinkStatus, LinkPlatform } from "../../../generated/prisma/client";
import { AppError } from "../../lib/errors";
import { resolveOrCreateTags } from "../tag/service";

type LinkWithTagsRaw = Omit<Link, "tags"> & { tags: { tag: Tag }[] };

export type LinkWithTags = Omit<Link, "tags"> & { tags: Tag[] };

function mapTags(raw: LinkWithTagsRaw): LinkWithTags {
  return { ...raw, tags: raw.tags.map((lt) => lt.tag) };
}

export async function getLinks(
  userId: string,
  filters?: { status?: LinkStatus; platform?: LinkPlatform },
): Promise<LinkWithTags[]> {
  const where = {
    userId,
    ...(filters?.status !== undefined && { status: filters.status }),
    ...(filters?.platform !== undefined && { platform: filters.platform }),
  };
  const links = await prisma.link.findMany({
    where,
    include: { tags: { include: { tag: true } } },
    orderBy: { createdAt: "desc" },
  });
  return links.map(mapTags);
}

export async function getLinkById(
  userId: string,
  linkId: string,
): Promise<LinkWithTags> {
  const link = await prisma.link.findUnique({
    where: { id: linkId },
    include: { tags: { include: { tag: true } } },
  });
  if (!link) throw new AppError("LINK_NOT_FOUND");
  if (link.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  return mapTags(link);
}

export async function createLink(
  userId: string,
  data: {
    url: string;
    customName: string;
    note?: string;
    platform?: LinkPlatform;
    tags?: string[];
  },
): Promise<LinkWithTags> {
  const { tags: tagNames = [], ...linkData } = data;

  const link = await prisma.link.create({
    data: { userId, ...linkData },
  });

  if (tagNames.length > 0) {
    const tags = await resolveOrCreateTags(userId, tagNames);
    await prisma.linkTag.createMany({
      data: tags.map((tag) => ({ linkId: link.id, tagId: tag.id })),
      skipDuplicates: true,
    });
  }

  return getLinkById(userId, link.id);
}

export async function updateLink(
  id: string,
  userId: string,
  data: {
    url?: string;
    customName?: string;
    note?: string;
    platform?: LinkPlatform;
    status?: LinkStatus;
    usedInProject?: string;
    tags?: string[];
  },
): Promise<LinkWithTags> {
  const existing = await prisma.link.findUnique({ where: { id } });
  if (!existing) throw new AppError("LINK_NOT_FOUND");
  if (existing.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");

  const { tags: tagNames, ...linkData } = data;

  if (Object.keys(linkData).length > 0) {
    await prisma.link.update({ where: { id }, data: linkData });
  }

  if (tagNames !== undefined) {
    if (tagNames.length === 0) {
      await prisma.linkTag.deleteMany({ where: { linkId: id } });
    } else {
      const newTags = await resolveOrCreateTags(userId, tagNames);
      const newTagIds = new Set(newTags.map((t) => t.id));

      const current = await prisma.linkTag.findMany({ where: { linkId: id } });
      const currentTagIds = new Set(current.map((lt) => lt.tagId));

      const toDelete = [...currentTagIds].filter((tid) => !newTagIds.has(tid));
      if (toDelete.length > 0) {
        await prisma.linkTag.deleteMany({
          where: { linkId: id, tagId: { in: toDelete } },
        });
      }

      const toAdd = [...newTagIds].filter((tid) => !currentTagIds.has(tid));
      if (toAdd.length > 0) {
        await prisma.linkTag.createMany({
          data: toAdd.map((tagId) => ({ linkId: id, tagId })),
          skipDuplicates: true,
        });
      }
    }
  }

  return getLinkById(userId, id);
}

export async function deleteLink(id: string, userId: string): Promise<void> {
  const link = await prisma.link.findUnique({ where: { id } });
  if (!link) throw new AppError("LINK_NOT_FOUND");
  if (link.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  await prisma.link.delete({ where: { id } });
}
