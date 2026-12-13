# PocketLinks

Personal link collection — save articles, videos and posts, organise them with your own tags, and browse them as a graph.

**Live:** https://pocketlinks.vercel.app

![CI](https://github.com/Sionps/PocketLinks/actions/workflows/ci.yml/badge.svg)

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| F["Next.js frontend<br/>(Vercel)"]
    F -->|"rewrite /api/* (same origin)"| A["Elysia API on Bun<br/>(Vercel Function)"]
    A -->|"Prisma · TLS"| D[("PostgreSQL<br/>(Neon)")]
```

- **Same-origin API proxy.** The frontend rewrites `/api/*` to the API, so the browser only talks to one origin: the session lives in an `httpOnly`, `SameSite=Lax` cookie and no CORS allow-list is needed in production.
- **Auth.** GitHub sign-in (Google optional) through [Better Auth](https://www.better-auth.com), with database-backed sessions. Every service function takes `userId` and enforces ownership in the query.
- **Migrations at deploy.** `prisma migrate deploy` runs in the API build (Vercel) and as a one-shot `migrate` job (Docker Compose) before the API starts.

| Layer | Stack |
|---|---|
| Frontend | Next.js 15 (App Router), React Flow, Zustand, Tailwind |
| API | Bun, Elysia, Prisma 7 (`@prisma/adapter-pg`) |
| Database | PostgreSQL 16 |
| Delivery | Docker, GitHub Actions, Vercel, Neon |

## Run locally (Docker)

```bash
cp .env.example .env          # then set real values: openssl rand -base64 48
docker compose up -d --build  # http://localhost:3000
docker compose --profile tools up -d pgadmin   # optional, http://127.0.0.1:5050
```

The stack: `postgres` (healthchecked) → `migrate` (runs once, must succeed) → `core-backend` → `frontend`. Only the frontend is published; Postgres and pgAdmin bind to `127.0.0.1`.

## Security

| Control | Where |
|---|---|
| Multi-stage images, pinned base tags, OS packages upgraded at build | `*/Dockerfile.*` |
| Containers run as non-root, read-only root FS, all capabilities dropped, `no-new-privileges` | `docker-compose.yml` |
| Runtime images ship no build tooling (no npm/npx in the frontend image) | `frontend/Dockerfile.frontend` |
| Secrets only via environment; `.env*` ignored by git and Docker | `.env.example`, `.gitignore`, `.dockerignore` |
| Secret scanning over full git history (gitleaks) | `.github/workflows/ci.yml` |
| Image scanning (Trivy): build fails on fixable CRITICAL, HIGH+ reported to the Security tab | `.github/workflows/ci.yml` |
| Least-privilege `GITHUB_TOKEN` per job | `.github/workflows/ci.yml` |
| Weekly dependency, base image and action updates | `.github/dependabot.yml` |

## Deployment

Push to `main` → Vercel builds two projects from this repo: `frontend/` (Next.js) and `core-backend/` (Elysia, Bun runtime). The database is Neon, provisioned through the Vercel Marketplace, which injects `DATABASE_URL`.
