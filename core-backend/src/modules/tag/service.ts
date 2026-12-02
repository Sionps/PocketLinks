import { prisma } from "../db/prisma";
import { AppError } from "../../lib/errors";
import type { Tag } from "../../../generated/prisma/client";

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

export async function getTags(userId: string): Promise<Tag[]> {
  return prisma.tag.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  });
}

export async function getTagById(id: string, userId: string): Promise<Tag> {
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) throw new AppError("TAG_NOT_FOUND");
  if (tag.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  return tag;
}

export async function createTag(userId: string, name: string): Promise<Tag> {
  const normalizedName = normalizeName(name);
  const existing = await prisma.tag.findUnique({
    where: { userId_name: { userId, name: normalizedName } },
  });
  if (existing)
    throw new AppError(
      "TAG_ALREADY_EXISTS",
      `Tag "${normalizedName}" already exists`,
    );
  return prisma.tag.create({ data: { userId, name: normalizedName } });
}

export async function updateTag(
  id: string,
  userId: string,
  name: string,
): Promise<Tag> {
  const normalizedName = normalizeName(name);
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) throw new AppError("TAG_NOT_FOUND");
  if (tag.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");

  const conflict = await prisma.tag.findUnique({
    where: { userId_name: { userId, name: normalizedName } },
  });
  if (conflict && conflict.id !== id) {
    throw new AppError(
      "TAG_ALREADY_EXISTS",
      `Tag "${normalizedName}" already exists`,
    );
  }

  return prisma.tag.update({ where: { id }, data: { name: normalizedName } });
}

export async function deleteTag(id: string, userId: string): Promise<void> {
  const tag = await prisma.tag.findUnique({ where: { id } });
  if (!tag) throw new AppError("TAG_NOT_FOUND");
  if (tag.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  await prisma.tag.delete({ where: { id } });
}

export async function addTagToLink(
  linkId: string,
  tagId: string,
  userId: string,
): Promise<void> {
  const [link, tag] = await Promise.all([
    prisma.link.findUnique({ where: { id: linkId } }),
    prisma.tag.findUnique({ where: { id: tagId } }),
  ]);

  if (!link) throw new AppError("LINK_NOT_FOUND");
  if (link.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  if (!tag) throw new AppError("TAG_NOT_FOUND");
  if (tag.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");

  await prisma.linkTag.upsert({
    where: { linkId_tagId: { linkId, tagId } },
    create: { linkId, tagId },
    update: {},
  });
}

export async function removeTagFromLink(
  linkId: string,
  tagId: string,
  userId: string,
): Promise<void> {
  const [link, tag] = await Promise.all([
    prisma.link.findUnique({ where: { id: linkId } }),
    prisma.tag.findUnique({ where: { id: tagId } }),
  ]);

  if (!link) throw new AppError("LINK_NOT_FOUND");
  if (link.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  if (!tag) throw new AppError("TAG_NOT_FOUND");
  if (tag.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");

  const junction = await prisma.linkTag.findUnique({
    where: { linkId_tagId: { linkId, tagId } },
  });
  if (!junction) return;

  await prisma.linkTag.delete({ where: { linkId_tagId: { linkId, tagId } } });
}

// Batch helper: resolve string[] tag names → Tag entities, creating missing ones.
// Used during link creation where the client sends tag names, not IDs.
export async function resolveOrCreateTags(
  userId: string,
  names: string[],
): Promise<Tag[]> {
  const uniqueNames = [...new Set(names.map(normalizeName))];
  if (uniqueNames.length === 0) return [];

  const existing = await prisma.tag.findMany({
    where: { userId, name: { in: uniqueNames } },
  });

  const existingNames = new Set(existing.map((t) => t.name));
  const missingNames = uniqueNames.filter((n) => !existingNames.has(n));

  if (missingNames.length > 0) {
    await prisma.tag.createMany({
      data: missingNames.map((name) => ({ userId, name })),
      skipDuplicates: true,
    });
  }

  return prisma.tag.findMany({
    where: { userId, name: { in: uniqueNames } },
    orderBy: { name: "asc" },
  });
}
