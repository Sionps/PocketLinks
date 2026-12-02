# Auth Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add email + password authentication to PocketLinks using JWT access tokens (15min) and httpOnly refresh cookies (7d), replacing the current `x-user-id` header placeholder across all controllers.

**Architecture:** Four-route `authController` handles register/login/refresh/logout. A shared `authMiddleware` Elysia plugin verifies access tokens and injects `userId` into context — applied to `tagController` and `linkController` to replace the existing `x-user-id` header derive. Service layer handles password hashing with Bun's built-in API.

**Tech Stack:** Bun, Elysia.js, `@elysiajs/jwt`, Prisma (PostgreSQL), TypeScript

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `core-backend/.env` | Modify | Add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` |
| `src/lib/errors.ts` | Modify | Add `INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`, `INVALID_TOKEN` to `AppErrorCode` |
| `src/modules/auth/model.ts` | Create | `RegisterBody`, `LoginBody` Elysia `t` schemas |
| `src/modules/auth/service.ts` | Create | `register()` and `login()` — password hashing, Prisma queries |
| `src/lib/auth-middleware.ts` | Create | Shared Elysia plugin — verifies access token, injects `userId` |
| `src/modules/auth/index.ts` | Create | `authController` — 4 routes with JWT signing and cookie handling |
| `src/app.ts` | Modify | Register `authController` |
| `src/modules/tag/index.ts` | Modify | Update `ERROR_STATUS` + replace `x-user-id` derive with `authMiddleware` |
| `src/modules/links/index.ts` | Modify | Update `ERROR_STATUS` + replace `x-user-id` derive with `authMiddleware` |

---

## ~~Task 1: Install `@elysiajs/jwt` and configure env vars~~ ✅ DONE

`@elysiajs/jwt` already in `package.json`. JWT secrets already in `.env`.

---

## ~~Task 2: Add auth error codes and update `ERROR_STATUS` in existing controllers~~ ✅ DONE

`errors.ts` already has all 3 codes. `ERROR_STATUS` in both controllers already has all codes.

---

## ~~Task 3: Create `auth/model.ts`~~ ✅ DONE

`src/modules/auth/model.ts` already exists with `RegisterBody` and `LoginBody`.

---

## Task 4: Create `auth/service.ts`

**Context:** The Prisma schema already has a `User` model with `email` (unique) and `passwordHash` fields. `Bun.password.hash()` / `Bun.password.verify()` are built-in — no extra package needed. The service returns only safe fields (never `passwordHash`).

**Files:**
- Create: `src/modules/auth/service.ts`

- [ ] **Step 1: Write `service.ts`**

```ts
import { prisma } from "../db/prisma";
import { AppError } from "../../lib/errors";

export async function register(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError("EMAIL_ALREADY_EXISTS");

  const passwordHash = await Bun.password.hash(password);
  return prisma.user.create({
    data: { email, passwordHash },
    select: { id: true, email: true, createdAt: true },
  });
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError("INVALID_CREDENTIALS");

  const valid = await Bun.password.verify(password, user.passwordHash);
  if (!valid) throw new AppError("INVALID_CREDENTIALS");

  return { id: user.id, email: user.email };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/modules/auth/service.ts
git commit -m "feat: add auth service (register, login)"
```

---

## Task 5: Create `auth-middleware.ts`

**Context:** Named plugin (`name: "auth-middleware"`) so Elysia deduplicates it when applied to multiple controllers. Reads `Authorization: Bearer <token>`, verifies with the access secret, injects `userId` into context. Throws `AppError("INVALID_TOKEN")` on any failure — caught by each controller's existing `.onError()`.

**Files:**
- Create: `src/lib/auth-middleware.ts`

- [ ] **Step 1: Write `auth-middleware.ts`**

```ts
import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { AppError } from "./errors";

export const authMiddleware = new Elysia({ name: "auth-middleware" })
  .use(
    jwt({
      name: "jwt",
      secret: process.env.JWT_ACCESS_SECRET!,
    })
  )
  .derive(async ({ jwt, headers }) => {
    const authorization = headers["authorization"];
    const token =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;

    if (!token) throw new AppError("INVALID_TOKEN");

    const payload = await jwt.verify(token);
    if (!payload || typeof payload.userId !== "string")
      throw new AppError("INVALID_TOKEN");

    return { userId: payload.userId };
  });
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/auth-middleware.ts
git commit -m "feat: add JWT auth middleware plugin"
```

---

## Task 6: Create `auth/index.ts` and register in `app.ts`

**Context:** Two named jwt plugins — `accessJwt` (15 min) and `refreshJwt` (7 days) — each with a different secret. The `exp` string format (`"15m"`, `"7d"`) is handled by the underlying `jose` library. Refresh token is stored in an `httpOnly; SameSite=Strict` cookie scoped to path `/auth/refresh`. Access token returned in response body only.

**Files:**
- Create: `src/modules/auth/index.ts`
- Modify: `src/app.ts`

- [ ] **Step 1: Write `auth/index.ts`**

```ts
import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { register, login } from "./service";
import { RegisterBody, LoginBody } from "./model";

const ERROR_STATUS: Record<AppErrorCode, number> = {
  TAG_NOT_FOUND: 404,
  TAG_ALREADY_EXISTS: 409,
  LINK_NOT_FOUND: 404,
  UNAUTHORIZED_ACCESS: 403,
  INVALID_CREDENTIALS: 401,
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_TOKEN: 401,
};

const ok = <T>(data: T) => ({ data, error: null });

export const authController = new Elysia({ prefix: "/auth" })
  .use(jwt({ name: "accessJwt", secret: process.env.JWT_ACCESS_SECRET!, exp: "15m" }))
  .use(jwt({ name: "refreshJwt", secret: process.env.JWT_REFRESH_SECRET!, exp: "7d" }))
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .post(
    "/register",
    async ({ body, accessJwt, refreshJwt, cookie, set }) => {
      const user = await register(body.email, body.password);
      const accessToken = await accessJwt.sign({ userId: user.id });
      const refreshToken = await refreshJwt.sign({ userId: user.id });
      cookie.refreshToken.set({
        value: refreshToken,
        httpOnly: true,
        sameSite: "strict",
        path: "/auth/refresh",
        maxAge: 60 * 60 * 24 * 7,
      });
      set.status = 201;
      return ok({ accessToken, user });
    },
    { body: RegisterBody }
  )
  .post(
    "/login",
    async ({ body, accessJwt, refreshJwt, cookie }) => {
      const user = await login(body.email, body.password);
      const accessToken = await accessJwt.sign({ userId: user.id });
      const refreshToken = await refreshJwt.sign({ userId: user.id });
      cookie.refreshToken.set({
        value: refreshToken,
        httpOnly: true,
        sameSite: "strict",
        path: "/auth/refresh",
        maxAge: 60 * 60 * 24 * 7,
      });
      return ok({ accessToken, user });
    },
    { body: LoginBody }
  )
  .post("/refresh", async ({ accessJwt, refreshJwt, cookie }) => {
    const token = cookie.refreshToken.value;
    if (!token) throw new AppError("INVALID_TOKEN");

    const payload = await refreshJwt.verify(token);
    if (!payload || typeof payload.userId !== "string")
      throw new AppError("INVALID_TOKEN");

    const accessToken = await accessJwt.sign({ userId: payload.userId });
    return ok({ accessToken });
  })
  .post("/logout", ({ cookie }) => {
    cookie.refreshToken.remove();
    return ok(null);
  });
```

- [ ] **Step 2: Update `src/app.ts`**

Replace the entire file:
```ts
import { Elysia } from "elysia";
import { authController } from "./modules/auth";
import { tagController } from "./modules/tag";
import { linkController } from "./modules/links";

export const app = new Elysia()
  .get("/", () => "Hello World")
  .use(authController)
  .use(tagController)
  .use(linkController);
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/modules/auth/index.ts src/app.ts
git commit -m "feat: add auth controller (register, login, refresh, logout)"
```

---

## Task 7: Replace `x-user-id` derive with `authMiddleware` in tag and links controllers

**Context:** Both controllers currently use `.derive(({ headers }) => ({ userId: headers["x-user-id"] ?? "" }))`. Replace with `.use(authMiddleware)`. The `userId` shape in context is identical — all route handlers remain unchanged. `ERROR_STATUS` was already updated in Task 2.

**Files:**
- Modify: `src/modules/tag/index.ts`
- Modify: `src/modules/links/index.ts`

- [ ] **Step 1: Replace full content of `src/modules/tag/index.ts`**

```ts
import { Elysia } from "elysia";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { authMiddleware } from "../../lib/auth-middleware";
import {
  getTags,
  getTagById,
  createTag,
  updateTag,
  deleteTag,
  addTagToLink,
  removeTagFromLink,
} from "./service";
import { CreateTagBody, UpdateTagBody, TagParams, TagLinkParams } from "./model";

const ERROR_STATUS: Record<AppErrorCode, number> = {
  TAG_NOT_FOUND: 404,
  TAG_ALREADY_EXISTS: 409,
  LINK_NOT_FOUND: 404,
  UNAUTHORIZED_ACCESS: 403,
  INVALID_CREDENTIALS: 401,
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_TOKEN: 401,
};

const ok = <T>(data: T) => ({ data, error: null });

export const tagController = new Elysia({ prefix: "/tags" })
  .use(authMiddleware)
  .onError(({ error, set }) => {
    if (error instanceof AppError) {
      set.status = ERROR_STATUS[error.code];
      return { data: null, error: { code: error.code, message: error.message } };
    }
  })
  .get("/", async ({ userId }) => {
    const tags = await getTags(userId);
    return ok(tags);
  })
  .get(
    "/:id",
    async ({ params, userId }) => {
      const tag = await getTagById(params.id, userId);
      return ok(tag);
    },
    { params: TagParams }
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const tag = await createTag(userId, body.name);
      set.status = 201;
      return ok(tag);
    },
    { body: CreateTagBody }
  )
  .patch(
    "/:id",
    async ({ params, body, userId }) => {
      const tag = await updateTag(params.id, userId, body.name);
      return ok(tag);
    },
    { params: TagParams, body: UpdateTagBody }
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      await deleteTag(params.id, userId);
      set.status = 204;
    },
    { params: TagParams }
  )
  .post(
    "/:id/links/:linkId",
    async ({ params, userId, set }) => {
      await addTagToLink(params.linkId, params.id, userId);
      set.status = 204;
    },
    { params: TagLinkParams }
  )
  .delete(
    "/:id/links/:linkId",
    async ({ params, userId, set }) => {
      await removeTagFromLink(params.linkId, params.id, userId);
      set.status = 204;
    },
    { params: TagLinkParams }
  );
```

- [ ] **Step 2: Replace full content of `src/modules/links/index.ts`**

```ts
import { Elysia } from "elysia";
import { AppError, type AppErrorCode } from "../../lib/errors";
import { authMiddleware } from "../../lib/auth-middleware";
import { getLinks, getLinkById, createLink, updateLink, deleteLink } from "./service";
import { CreateLinkBody, UpdateLinkBody, LinkParams, LinkQuery } from "./model";

const ERROR_STATUS: Record<AppErrorCode, number> = {
  TAG_NOT_FOUND: 404,
  TAG_ALREADY_EXISTS: 409,
  LINK_NOT_FOUND: 404,
  UNAUTHORIZED_ACCESS: 403,
  INVALID_CREDENTIALS: 401,
  EMAIL_ALREADY_EXISTS: 409,
  INVALID_TOKEN: 401,
};

const ok = <T>(data: T) => ({ data, error: null });

export const linkController = new Elysia({ prefix: "/links" })
  .use(authMiddleware)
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
    { query: LinkQuery }
  )
  .get(
    "/:id",
    async ({ params, userId }) => {
      const link = await getLinkById(userId, params.id);
      return ok(link);
    },
    { params: LinkParams }
  )
  .post(
    "/",
    async ({ body, userId, set }) => {
      const link = await createLink(userId, body);
      set.status = 201;
      return ok(link);
    },
    { body: CreateLinkBody }
  )
  .patch(
    "/:id",
    async ({ params, body, userId }) => {
      const link = await updateLink(params.id, userId, body);
      return ok(link);
    },
    { params: LinkParams, body: UpdateLinkBody }
  )
  .delete(
    "/:id",
    async ({ params, userId, set }) => {
      await deleteLink(params.id, userId);
      set.status = 204;
    },
    { params: LinkParams }
  );
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
bunx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 4: Smoke-test all auth endpoints**

Start services:
```bash
docker compose up -d
```

Register a new user:
```bash
curl -s -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c /tmp/cookies.txt | jq
```
Expected: `{ "data": { "accessToken": "<jwt>", "user": { "id": "...", "email": "test@example.com", "createdAt": "..." } }, "error": null }`

Login:
```bash
curl -s -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  -c /tmp/cookies.txt | jq
```
Expected: same shape, HTTP 200.

Access a protected route (replace `TOKEN` with `accessToken` from login response):
```bash
curl -s http://localhost:4000/tags \
  -H "Authorization: Bearer TOKEN" | jq
```
Expected: `{ "data": [], "error": null }`

Access without token:
```bash
curl -s http://localhost:4000/tags | jq
```
Expected: `{ "data": null, "error": { "code": "INVALID_TOKEN", "message": "INVALID_TOKEN" } }`

Refresh:
```bash
curl -s -X POST http://localhost:4000/auth/refresh \
  -b /tmp/cookies.txt -c /tmp/cookies.txt | jq
```
Expected: `{ "data": { "accessToken": "<new-jwt>" }, "error": null }`

Logout:
```bash
curl -s -X POST http://localhost:4000/auth/logout \
  -b /tmp/cookies.txt | jq
```
Expected: `{ "data": null, "error": null }`

- [ ] **Step 5: Commit**

```bash
git add src/modules/tag/index.ts src/modules/links/index.ts
git commit -m "feat: protect tag and link routes with JWT auth middleware"
```
