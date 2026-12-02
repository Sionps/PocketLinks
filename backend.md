# BACKEND.md

## Backend Guide – PocketLinks (Hybrid Style)

This document is the **single source of truth for the backend** of PocketLinks.
เอกสารนี้ออกแบบมาเพื่อ:
- ให้เจ้าของโปรเจกต์อ่านเองแล้วไม่หลงทาง
- ให้ AI (Codex / coding agents) อ่านแล้วเข้าใจบริบทและขอบเขตงานตรงกัน
- ใช้เป็น reference ระหว่างพัฒนา, refactor, และ debug

> **Rule of this document**
> - Headings / structure: English
> - Explanations / intent: Thai (with key English terms)

---

## 1. Backend Responsibility

The backend is responsible for **all business logic and data integrity**.

หน้าที่หลักของ backend:
1. Manage Link data (create / update / delete / query)
2. Manage Tag system (user-defined tags only)
3. Enforce business rules (frontend must not guess)
4. Enforce authentication and ownership (user scope)
5. Provide deterministic and predictable REST APIs

Backend **must NOT**:
- Render UI
- Store client-side state
- Introduce features outside defined scope

---

## 2. Core Domain Concepts

### 2.1 Link

A **Link** represents any saved resource.

- Can be anything: article, video, social post, reference, idea
- Belongs to exactly one User
- Can have multiple Tags
- Has a usage status (NEW / USING / USED)

Link คือ entity หลักของระบบ ทุก business logic จะหมุนรอบ Link

---

### 2.2 Tag

A **Tag** is a user-defined label.

- No fixed categories
- Tag is scoped per user (not global)
- Same tag name can exist for different users

Tag ใช้สำหรับจัดระเบียบความคิด ไม่ใช่ taxonomy แบบตายตัว

---

### 2.3 LinkTag (Join Table)

`LinkTag` represents a many-to-many relationship between Link and Tag.

- One Link → many Tags
- One Tag → many Links
- Prevents duplicate tag assignment

LinkTag เป็นหัวใจของระบบ tag ที่ scale ได้จริง

---

## 3. Architectural Principles

### 3.1 Separation of Concerns

Responsibilities must be separated clearly:

- **Routes**: Define endpoints and attach middleware
- **Controller**: Parse request and format response
- **Service**: Business logic (no HTTP knowledge)
- **Lib**: Infrastructure-level utilities

Controller ต้องบาง (thin controller)
Service คือที่อยู่ของ logic ทั้งหมด

---

### 3.2 User Scope Enforcement

Every request (except auth) must:
1. Pass authentication middleware
2. Resolve `userId` from token
3. Query and mutate data only within that user scope

❗ Never accept `userId` directly from client input

---

## 4. API Design Rules

APIs must be RESTful and resource-oriented.

- Use correct HTTP methods
- Predictable URL structure (`/links`, `/tags`)
- Consistent response shape

### 4.1 Standard Response Format

```json
{
  "data": {},
  "error": null
}
```

Error response:
```json
{
  "data": null,
  "error": {
    "code": "DOMAIN_ERROR_CODE",
    "message": "Human readable message"
  }
}
```

Response format must be consistent across all endpoints

---

## 5. Business Logic Rules (Critical)

### 5.1 Link Creation Rules

- URL must be valid
- `customName` is required
- Tags must be normalized (trim, lowercase)
- Duplicate tags for the same user are not allowed

Backend decides how tags are resolved (create vs reuse)

---

### 5.2 Tag Resolution Rules

- Input is always `string[]`
- Backend resolves to Tag entities
- Frontend should not manage Tag IDs directly

This prevents data inconsistency and UI bugs

---

### 5.3 Updating Link Tags

- Use **replace strategy**, not append
- Diff old vs new tag set
- Remove unused relations
- Add missing relations

This keeps LinkTag relations clean

---

## 6. Database Rules

- Prisma schema is the single source of truth
- All DB access must go through service layer
- Avoid raw SQL unless absolutely necessary

### 6.1 Indexing Intent

- Index `userId` on all major tables
- Index fields used for filtering (status, platform)
- Do not add indexes without query justification

---

## 7. Error Handling Strategy

- Service layer throws domain errors
- Controller maps domain errors to HTTP responses
- Global error middleware formats final response

Examples of domain errors:
- LINK_NOT_FOUND
- TAG_ALREADY_EXISTS
- UNAUTHORIZED_ACCESS

---

## 8. Development Workflow

Recommended order of implementation:
1. Update Prisma schema
2. Implement service functions
3. Implement controller
4. Implement routes
5. Add tests for critical behavior

Do not design frontend behavior before backend rules are finalized

---

## 9. AI Usage Rules (For Codex / Agents)

AI assistants must:
- Follow SRS + BACKEND.md strictly
- Respect existing API contracts
- Explain trade-offs before large changes

AI assistants must NOT:
- Introduce new features implicitly
- Change database schema without approval
- Guess business rules

---

## 10. Definition of Done (Backend)

Backend is considered done when:
- Link CRUD works correctly
- Tag system is consistent and scalable
- Search and filter work as expected
- Ownership guard exists on all endpoints
- Error responses are consistent
- Application runs via docker-compose

---

## 11. Future Extensions (Out of Scope)

- Browser extension
- Mobile share integration
- AI auto-tagging
- Soft delete / archive

⚠️ These are intentionally excluded from current scope

---

End of BACKEND.md

