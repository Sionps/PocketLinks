# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**PocketLinks** – a personal link collection system for organizing saved resources (articles, videos, social posts, etc.) with user-defined tags.

Stack: **Bun + Elysia.js** (backend) · **Next.js App Router** (frontend, not yet scaffolded) · **Prisma + PostgreSQL** · **Docker Compose**

---

## Commands

### Backend (`core-backend/`)

```bash
# Start with hot reload (runs inside Docker, or directly with Bun)
bun run dev

# Run database migrations
bunx prisma migrate dev

# Regenerate Prisma client after schema changes
bunx prisma generate

# Open Prisma Studio
bunx prisma studio
```

### Docker (from project root)

```bash
# Production-like stack: postgres → migrate (one-shot) → core-backend → frontend on :3000
# Needs ./.env (copy .env.example). No hot reload; for dev run `bun run dev` in each app.
docker compose up -d --build

# Optional pgAdmin on 127.0.0.1:5050
docker compose --profile tools up -d pgadmin

# View backend logs
docker compose logs -f core-backend
```

No lint or test scripts are configured yet.

---

## Architecture

### Backend Module Structure

Each feature lives in `src/modules/<feature>/` with three files:

| File | Responsibility |
|------|---------------|
| `index.ts` | Elysia controller — mounts routes, attaches `.onError()`, formats HTTP responses |
| `service.ts` | Business logic — all Prisma queries, ownership checks, domain throws |
| `model.ts` | Elysia type schemas for request validation |

Controllers are thin: they call one service function and wrap the result. All logic belongs in the service.

New controllers are registered in `src/app.ts` via `app.use(yourController)`.

### Error Handling

Services throw `AppError(code, message?)` from `src/lib/errors.ts` — never return error objects. Each controller's `.onError()` catches `AppError` and maps it to an HTTP status via the `ERROR_STATUS` record. Unknown errors bubble up as 500.

```
Service throws AppError → Controller .onError() → { data: null, error: { code, message } }
```

### API Response Format

All endpoints must return this shape:

```json
// Success
{ "data": <payload>, "error": null }

// Error
{ "data": null, "error": { "code": "DOMAIN_CODE", "message": "..." } }
```

Use the `ok(data)` helper already defined in each controller file.

### Database

Prisma schema at `core-backend/prisma/schema.prisma` is the source of truth. Generated client outputs to `generated/prisma/` (gitignored). Always run `prisma generate` after schema changes.

Core models: **User → Link** (many), **User → Tag** (many), **Link ↔ Tag** via **LinkTag** join table.

Tag names are normalized to `trim().toLowerCase()` before any DB operation. Tags are unique per `(userId, name)`.

### Auth (Placeholder)

JWT middleware is not yet implemented. Controllers currently read `userId` from the `x-user-id` header:

```ts
.derive(({ headers }) => ({ userId: headers["x-user-id"] ?? "" }))
```

Every service function takes `userId` as a parameter and enforces ownership — never trust userId from the request body.

---

## Implementation Status

| Module | Status |
|--------|--------|
| `tag` | Fully implemented (CRUD + link attachment + batch resolve) |
| `links` | Skeleton only — stub functions, no routes |
| `auth` | Empty |
| `dashboard` | Empty |
| `metadata` | Empty |
| Frontend | Not scaffolded (Dockerfile only) |

---

## Key Business Rules

- **Tag update strategy on links**: replace (diff old vs. new set), not append.
- **Tag resolution**: frontend sends `string[]` names; backend resolves to Tag entities via `resolveOrCreateTags()`, creating missing ones atomically.
- **Link creation**: `customName` is required; URL must be valid; tags normalized on input.
- Do not change the Prisma schema without explicit instruction.
- Do not introduce features outside the defined scope.
