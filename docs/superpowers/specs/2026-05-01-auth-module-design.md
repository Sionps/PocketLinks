# Auth Module Design

> **STATUS: APPROVED — ready for writing-plans**

## Overview

Add email + password authentication to PocketLinks using JWT (access token) + refresh token (httpOnly cookie). Replace the current `x-user-id` header placeholder in tag and links controllers with real JWT middleware.

---

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/register` | Create user, return access token + set refresh cookie |
| `POST` | `/auth/login` | Verify credentials, return access token + set refresh cookie |
| `POST` | `/auth/refresh` | Read refresh cookie, return new access token |
| `POST` | `/auth/logout` | Clear refresh cookie |

---

## Tokens & Security

- **Access token** — JWT, 15min expiry, contains `userId`, returned in response body. Client sends via `Authorization: Bearer <token>` header.
- **Refresh token** — JWT, 7 days expiry, contains `userId`, stored in `httpOnly; SameSite=Strict` cookie at path `/auth/refresh`.
- **Password hashing** — Bun's built-in `Bun.password.hash()` / `Bun.password.verify()` (bcrypt, no extra package needed).
- **JWT library** — `@elysiajs/jwt` (official Elysia plugin).
- **Env vars** — `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` added to `.env`.

---

## Auth Middleware

A shared Elysia plugin at `src/lib/auth-middleware.ts` that:
1. Reads `Authorization: Bearer <token>` from request headers
2. Verifies the access token using `JWT_ACCESS_SECRET`
3. Injects `userId` into Elysia context
4. Throws `INVALID_TOKEN` (401) if missing or invalid

Applied to `tagController` and `linkController`, replacing the current `x-user-id` header derive.

---

## Error Codes (additions to lib/errors.ts)

| Code | HTTP Status |
|------|-------------|
| `INVALID_CREDENTIALS` | 401 |
| `EMAIL_ALREADY_EXISTS` | 409 |
| `INVALID_TOKEN` | 401 |

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/modules/auth/model.ts` | Create | Request schemas (RegisterBody, LoginBody) |
| `src/modules/auth/service.ts` | Create | register, login business logic |
| `src/modules/auth/index.ts` | Create | Controller: 4 routes + cookie handling |
| `src/lib/auth-middleware.ts` | Create | Shared Elysia plugin — validates access token, injects `userId` |
| `src/lib/errors.ts` | Modify | Add 3 new error codes |
| `src/modules/tag/index.ts` | Modify | Replace `x-user-id` derive with auth middleware |
| `src/modules/links/index.ts` | Modify | Replace `x-user-id` derive with auth middleware |
| `src/app.ts` | Modify | Register `authController` |
| `core-backend/.env` | Modify | Add `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` |
