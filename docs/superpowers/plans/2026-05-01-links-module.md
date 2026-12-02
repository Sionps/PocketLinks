# Links Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the complete links module (model, service, controller) and register it in app.ts, following the same pattern as the tags module.

**Architecture:** Three files per module — `model.ts` for Elysia request schemas, `service.ts` for business logic with Prisma, `index.ts` for the controller. Tags are passed as string names on create/update and resolved via the existing `resolveOrCreateTags()` from the tag service. Update uses a replace strategy for tags.

**Tech Stack:** Bun, Elysia.js, Prisma (PostgreSQL), TypeScript

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/modules/links/model.ts` | Create | Elysia `t` schemas for request validation |
| `src/modules/links/service.ts` | Modify | All business logic, Prisma queries, ownership checks |
| `src/modules/links/index.ts` | Create | Controller: mount routes, `.onError()`, format responses |
| `src/app.ts` | Modify | Register `linkController` |

---

## Task 1: Define request schemas in model.ts

**Files:**
- Create: `src/modules/links/model.ts`

- [ ] **Step 1: Write model.ts**

```typescript
import { t } from "elysia";

const PlatformEnum = t.Union([
  t.Literal("WEB"),
  t.Literal("INSTAGRAM"),
  t.Literal("FACEBOOK"),
  t.Literal("TIKTOK"),
  t.Literal("YOUTUBE"),
  t.Literal("OTHER"),
]);

const StatusEnum = t.Union([
  t.Literal("NEW"),
  t.Literal("USING"),
  t.Literal("USED"),
]);

export const CreateLinkBody = t.Object({
  url: t.String({ minLength: 1 }),
  customName: t.String({ minLength: 1 }),
  note: t.Optional(t.String()),
  platform: t.Optional(PlatformEnum),
  tags: t.Optional(t.Array(t.String())),
});

export const UpdateLinkBody = t.Object({
  url: t.Optional(t.String({ minLength: 1 })),
  customName: t.Optional(t.String({ minLength: 1 })),
  note: t.Optional(t.String()),
  platform: t.Optional(PlatformEnum),
  status: t.Optional(StatusEnum),
  usedInProject: t.Optional(t.String()),
  tags: t.Optional(t.Array(t.String())),
});

export const LinkParams = t.Object({
  id: t.String(),
});

export const LinkQuery = t.Object({
  status: t.Optional(StatusEnum),
  platform: t.Optional(PlatformEnum),
});
```

---

## Task 2: Implement getLinks and getLinkById

**Files:**
- Modify: `src/modules/links/service.ts`

These two functions are already partially written but are missing tag includes and the correct return type.

- [ ] **Step 1: Replace the full service.ts with the base (getLinks + getLinkById only, stubs for the rest)**

```typescript
import { prisma } from "../db/prisma";
import type { Link, Tag, LinkStatus, LinkPlatform } from "../../../generated/prisma/client";
import { AppError } from "../../lib/errors";
import { resolveOrCreateTags } from "../tag/service";

export type LinkWithTags = Omit<Link, never> & { tags: Tag[] };

function mapTags(raw: { tags: { tag: Tag }[] } & Link): LinkWithTags {
  return { ...raw, tags: raw.tags.map((lt) => lt.tag) };
}

export async function getLinks(
  userId: string,
  filters?: { status?: LinkStatus; platform?: LinkPlatform },
): Promise<LinkWithTags[]> {
  const links = await prisma.link.findMany({
    where: { userId, ...filters },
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
  _userId: string,
  _data: unknown,
): Promise<LinkWithTags> {
  throw new Error("not implemented");
}

export async function updateLink(
  _id: string,
  _userId: string,
  _data: unknown,
): Promise<LinkWithTags> {
  throw new Error("not implemented");
}

export async function deleteLink(
  _id: string,
  _userId: string,
): Promise<void> {
  throw new Error("not implemented");
}
```

---

## Task 3: Implement createLink

**Files:**
- Modify: `src/modules/links/service.ts`

- [ ] **Step 1: Replace the createLink stub with the real implementation**

```typescript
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
```

- [ ] **Step 2: Verify with curl**

```bash
curl -X POST http://localhost:4000/links \
  -H "x-user-id: <your-user-id>" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","customName":"Example","tags":["design","ref"]}'
```

Expected: `{"data":{"id":"...","url":"https://example.com","tags":[{"id":"...","name":"design"},{"id":"...","name":"ref"}]},"error":null}` with status 201.

---

## Task 4: Implement updateLink

**Files:**
- Modify: `src/modules/links/service.ts`

- [ ] **Step 1: Replace the updateLink stub with the real implementation**

```typescript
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
```

- [ ] **Step 2: Verify with curl — update status and replace tags**

```bash
curl -X PATCH http://localhost:4000/links/<link-id> \
  -H "x-user-id: <your-user-id>" \
  -H "Content-Type: application/json" \
  -d '{"status":"USING","tags":["design"]}'
```

Expected: link returned with `status: "USING"` and only the `design` tag (previous tags removed).

---

## Task 5: Implement deleteLink

**Files:**
- Modify: `src/modules/links/service.ts`

- [ ] **Step 1: Replace the deleteLink stub with the real implementation**

```typescript
export async function deleteLink(id: string, userId: string): Promise<void> {
  const link = await prisma.link.findUnique({ where: { id } });
  if (!link) throw new AppError("LINK_NOT_FOUND");
  if (link.userId !== userId) throw new AppError("UNAUTHORIZED_ACCESS");
  await prisma.link.delete({ where: { id } });
}
```

- [ ] **Step 2: Verify with curl**

```bash
curl -X DELETE http://localhost:4000/links/<link-id> \
  -H "x-user-id: <your-user-id>" -v
```

Expected: HTTP 204 No Content.

---

## Task 6: Implement the controller in index.ts

**Files:**
- Create: `src/modules/links/index.ts`

- [ ] **Step 1: Write the full controller**

```typescript
import { Elysia } from "elysia";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { getLinks, getLinkById, createLink, updateLink, deleteLink } from "./service";
import { CreateLinkBody, UpdateLinkBody, LinkParams, LinkQuery } from "./model";

const ERROR_STATUS: Record<AppErrorCode, number> = {
  TAG_NOT_FOUND: 404,
  TAG_ALREADY_EXISTS: 409,
  LINK_NOT_FOUND: 404,
  UNAUTHORIZED_ACCESS: 403,
};

const ok = <T>(data: T) => ({ data, error: null });

export const linkController = new Elysia({ prefix: "/links" })
  .derive(({ headers }) => ({
    userId: (headers["x-user-id"] as string) ?? "",
  }))
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .get(
    "/",
    async ({ userId, query }) => {
      const links = await getLinks(userId, {
        status: query.status,
        platform: query.platform,
      });
      return ok(links);
    },
    { query: LinkQuery },
  )
  .get(
    "/:id",
    async ({ params, userId }) => {
      const link = await getLinkById(userId, params.id);
      return ok(link);
    },
    { params: LinkParams },
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const link = await createLink(userId, body);
      set.status = 201;
      return ok(link);
    },
    { body: CreateLinkBody },
  )
  .patch(
    "/:id",
    async ({ params, body, userId }) => {
      const link = await updateLink(params.id, userId, body);
      return ok(link);
    },
    { params: LinkParams, body: UpdateLinkBody },
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      await deleteLink(params.id, userId);
      set.status = 204;
    },
    { params: LinkParams },
  );
```

---

## Task 7: Register linkController in app.ts

**Files:**
- Modify: `src/app.ts`

- [ ] **Step 1: Add linkController import and registration**

```typescript
import { Elysia } from "elysia";
import { tagController } from "./modules/tag";
import { linkController } from "./modules/links";

export const app = new Elysia();

app.get("/", () => "Hello World");
app.use(tagController);
app.use(linkController);
```

- [ ] **Step 2: Verify all endpoints are reachable**

```bash
# List links (should return empty array)
curl http://localhost:4000/links -H "x-user-id: <your-user-id>"

# Filter by status
curl "http://localhost:4000/links?status=NEW" -H "x-user-id: <your-user-id>"

# Filter by platform
curl "http://localhost:4000/links?platform=YOUTUBE" -H "x-user-id: <your-user-id>"
```

Expected: `{"data":[],"error":null}` for all (no links yet).
