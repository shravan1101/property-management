---
paths:
  - "server/**"
---

# Backend

- Routes go in `routes/`, request handling in `controllers/`, schemas in `models/`, shared checks in `middleware/`.
- Every `/api` route except login needs a signed-in user; admin routes also check the role.
- Sign-in is a JWT in an httpOnly, SameSite cookie. State-changing requests need CSRF protection.
- Validate input with `zod`. Errors are `{ message, fields? }`.
- Uploads: generate the filename, check the file's content (`file-type`), enforce size limits, and clean up if saving fails.
- Media supports HTTP Range requests. Build paths from database records, never from raw request text.
- Tests use `node --test` with `supertest`, against a separate test database, never the real one.
