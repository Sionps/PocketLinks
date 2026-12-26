# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**PocketLinks** – a personal link collection system for organizing saved resources (articles, videos, social posts, etc.) with user-defined tags.

Stack: **Bun + Elysia.js** (backend) · **Next.js App Router** (frontend) · **Prisma + PostgreSQL** · **Docker Compose**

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

No lint or test scripts are configured yet. There are two checks; the backend one covers account linking and route protection and needs a migrated throwaway **local** database:

```bash
# in frontend/: graph layout and link helpers
bun lib/check.ts

# in core-backend/
DATABASE_URL=postgresql://... DATABASE_SSL=false bun scripts/check-auth-link.ts
```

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

### Auth

[Better Auth](https://www.better-auth.com) with social sign-in only: GitHub, plus Google when configured. There is no email/password. Sessions live in the database, in an `httpOnly` cookie. Config and the `authGuard` plugin are in `src/lib/auth.ts`; protected controllers do `.use(authGuard)` and receive `userId`.

Every service function takes `userId` as a parameter and enforces ownership — never trust userId from the request body.

- `BETTER_AUTH_URL` is the **frontend** origin. The Next rewrite forwards `/api/auth/*` with the path unchanged (and strips `/api` from everything else). OAuth redirect URI: `<frontend origin>/api/auth/callback/{github,google}`.
- Backend env: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`. Google is optional: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the backend plus `NEXT_PUBLIC_GOOGLE_LOGIN=1` on the frontend (build time).
- Account linking stays on Better Auth's strict defaults; do not add `trustedProviders`.
- Keep the two `node_modules/...` imports at the top of `auth.ts`. Without them the Vercel function crashes at startup, which local runs do not reproduce.

---

## Deployment

A push to `main` makes Vercel deploy `frontend/` and `core-backend/`, without waiting for CI. The backend build runs `prisma migrate deploy`. Check which database Preview deployments use before pushing a branch that contains a migration.

---

## Implementation Status

| Module | Status |
|--------|--------|
| `tag` | Fully implemented (CRUD + link attachment + batch resolve) |
| `links` | CRUD implemented |
| `auth` | Better Auth (`src/lib/auth.ts`, no module folder) |
| `dashboard` | Not started |
| `metadata` | Not started |
| Frontend | Login and graph app (`/login`, `/app`) |

---

## Key Business Rules

- **Tag update strategy on links**: replace (diff old vs. new set), not append.
- **Tag resolution**: frontend sends `string[]` names; backend resolves to Tag entities via `resolveOrCreateTags()`, creating missing ones atomically.
- **Link creation**: `customName` is required; URL must be valid; tags normalized on input.
- Do not change the Prisma schema without explicit instruction.
- Do not introduce features outside the defined scope.
