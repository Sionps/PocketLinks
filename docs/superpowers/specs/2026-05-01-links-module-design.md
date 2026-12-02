# Links Module Design

## Overview

Implement the `links` module for PocketLinks following the same controller/service/model pattern as the `tags` module. Links are the core entity of the system — each belongs to a user, can have multiple tags, and tracks usage status and platform.

---

## Endpoints

| Method | Path | Status | Description |
|--------|------|--------|-------------|
| `GET` | `/links` | 200 | List all user links with tags. Supports optional query filters. |
| `GET` | `/links/:id` | 200 | Get a single link with its tags. |
| `POST` | `/links` | 201 | Create a link. Tags resolved/created by name. |
| `PATCH` | `/links/:id` | 200 | Update link fields and/or replace tag set. |
| `DELETE` | `/links/:id` | 204 | Delete a link. LinkTag rows cascade automatically. |

---

## Request Shapes

**POST /links**
```ts
{
  url: string            // required, must be non-empty
  customName: string     // required
  note?: string
  platform?: LinkPlatform  // default: WEB
  tags?: string[]        // tag names — resolved or created
}
```

**PATCH /links/:id**
```ts
{
  url?: string
  customName?: string
  note?: string
  platform?: LinkPlatform
  status?: LinkStatus
  usedInProject?: string
  tags?: string[]        // full replacement — omit to leave tags unchanged
}
```

**GET /links query params**
```
?status=NEW|USING|USED
?platform=WEB|INSTAGRAM|FACEBOOK|TIKTOK|YOUTUBE|OTHER
```
Both are optional. Omitting returns all links.

---

## Response Shape

All endpoints use the standard envelope:
```json
{ "data": <payload>, "error": null }
```

Link payload includes an inline `tags` array (Tag objects, not just IDs):
```json
{
  "id": "...",
  "userId": "...",
  "url": "...",
  "customName": "...",
  "platform": "WEB",
  "status": "NEW",
  "tags": [{ "id": "...", "name": "design", ... }]
}
```

---

## Service Functions

| Function | Responsibility |
|----------|---------------|
| `getLinks(userId, filters?)` | findMany with tags included, optional status/platform filter |
| `getLinkById(userId, linkId)` | findUnique with tags, throws if not found or wrong owner |
| `createLink(userId, data)` | create link, call `resolveOrCreateTags`, insert LinkTag rows |
| `updateLink(id, userId, data)` | ownership check, update fields, replace tag set if tags provided |
| `deleteLink(id, userId)` | ownership check, delete link (cascade handles LinkTag) |

---

## Tag Handling

**On create:** Pass `tags` (string[]) through `resolveOrCreateTags()` (imported from tag service), then bulk-insert into `LinkTag`.

**On update (replace strategy):**
1. Fetch current `LinkTag` rows for this link
2. Resolve new tag names via `resolveOrCreateTags()`
3. Delete `LinkTag` rows whose `tagId` is not in the new set
4. Insert `LinkTag` rows for tags not already associated

**If `tags` is omitted on PATCH:** leave existing tags untouched.

---

## Error Codes

Reuses existing codes from `lib/errors.ts`:
- `LINK_NOT_FOUND` → 404
- `UNAUTHORIZED_ACCESS` → 403

No new error codes needed.

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `src/modules/links/service.ts` | Implement all service functions |
| `src/modules/links/model.ts` | Define Elysia type schemas |
| `src/modules/links/index.ts` | Controller with routes and `.onError()` |
| `src/app.ts` | Register `linkController` via `app.use()` |
