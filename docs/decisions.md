# Architecture decisions

## Auth token persistence (web)

**Decision:** Store the JWT in `sessionStorage` and keep the decoded session (user id, role, name, email) in an in-memory Angular signal service.

**Why:** Simplest option that survives a full page reload within the same browser tab, clears when the tab closes, and avoids long-lived XSS exposure of `localStorage`. The HTTP interceptor reads the token from the session service on each request.

## Password hashing

**Decision:** Use `argon2` (argon2id) for password hashes in seed and API.

## Prisma schema location

**Decision:** Keep `database/schema.prisma` and run Prisma with `--schema database/schema.prisma` (also set via root `package.json` `prisma.schema`).

## Prisma version

**Decision:** Use Prisma 6.x so `DATABASE_URL` stays in `schema.prisma` (no `prisma.config.ts`).

## Logout

**Decision:** `POST /auth/logout` is a no-op on the server for JWT (stateless). Clients discard the token. Endpoint exists for API symmetry and future token denylist.

## OpenAPI generation

**Decision:** Use `@asteasolutions/zod-to-openapi` with Zod schemas registered in the API OpenAPI registry; Swagger UI served at `/api/docs`.

## Classroom module details

- Classroom pages are limited to 100 results; omitted `page` and `limit` default to 1 and 20.
- A chapter without an explicit `orderIndex` is appended after the highest current order.
- Join codes are case-insensitive on input and canonicalized to uppercase; malformed lengths are validation errors.
- Classroom list/detail responses reveal the join code to teachers only. Students see class metadata and teacher identity, but no enrollment secret.
