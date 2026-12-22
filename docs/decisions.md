# Architecture decisions

## Single VPS, production and demonstration

- The target is one Ubuntu VPS, one API process and one trusted reverse proxy. Process-local login, teacher and autosave limits reset on restart. Nginx overwrites forwarding headers and adds an independent login limit. No public database port. `/health` is the deliberate exception to SPA routing.
- Use Node 22 for the SDK and Angular. Prisma CLI is a runtime dependency because every API start applies committed migrations. Keep the demo seed plain ESM so it needs no `tsx` in production. A separate development seed is not shipped. Never seed on startup. A fixed classroom ID and one transaction prevent duplicate datasets and avoid resetting rotated passwords. A finished assignment is `CLOSED`; students may list it only with their own graded submission.
- The existing model adapter buffered entire answers. Stream provider deltas instead of simulating typing, preserve the final message, and require multiple deltas in the smoke test. A valid production provider key is mandatory. A simulated provider tests transport but cannot certify live latency or key validity.
- Angular uses same-origin API URLs in production. Disable inline critical CSS loaders so CSP needs no inline scripts. Allow Angular component styles and the existing Google Fonts resources. The existing student API and statistics had no browser pages; expose them so both guides can be exercised.
- Host Certbot with a temporary HTTP-only challenge server solves the missing-certificate bootstrap without a Docker socket in the proxy. DNS ownership, SSH access, firewall configuration and real provider credentials belong to the operator; no VPS or domain was supplied for live verification.
- Treat 10 MB as 10 MiB of file content, plus 1 MiB proxy headroom. PostgreSQL dumps protect records and extracted text, not original uploads. Preserve the separate storage volume at the same mount point. The seven-file retention policy applies to successful database dumps.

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

## AI agent prototype

**Decision:** Keep the prototype's LLM boundary provider-neutral with the Vercel AI SDK and environment variables `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY`, optional `LLM_BASE_URL`, and `LLM_ENDPOINT` (`chat` or `responses`); the current adapter supports `openai` and OpenAI-compatible endpoints.

**Why:** The agent loop and tests must not depend on an unfinished business module or a specific provider. Fakes are used in tests; the CLI uses in-memory fake business data. `LLM_BASE_URL` configures an OpenAI-compatible API root and `LLM_ENDPOINT` selects its `chat` or `responses` API.

**Ambiguity:** `ai` 7.x currently declares Node `>=22`, while the repository engine is `>=20`. The prototype is implemented against the installed SDK and needs a Node 22 runtime (or a later pin to an `ai` release supporting Node 20) before production use.

## Questions and documents module

**Decision:** A question in any exam cannot be deleted; a question in an exam with at least one assignment cannot be edited. The API returns 409 with the blocking rule in the message.

**Ambiguity:** The API list describes API-15 through API-22 (8 IDs), while the requested behavior has document upload/list plus question create/list/detail/update/delete/approve (9 route operations). All requested operations are implemented and documented.

## Exams and assignments

**Decision:** `GET /assignments` returns role-specific fields from one endpoint. Teacher responses include status and classroom; student responses include only display metadata and `canStart`.

**Ambiguity:** API-23 through API-30 are implemented as the eight operations in this task. `effectiveStatus` is derived while reading and is not written back to `Assignment.status`; no scheduler is included.

## Frontend layout shell and toggleable navigation

**Decision:** Make `DashboardLayoutComponent` a persistent router shell with `<router-outlet />`, move the overview content into `DashboardHomeComponent`, and nest role pages (`''`, `'classrooms'`, `'classrooms/:id'`) as child routes under `/admin`, `/teacher`, and `/student` in `app.routes.ts` (removing the duplicate header from `ClassroomsComponent`).

**Why:** Keeping the sidebar and topbar in the parent route shell preserves navigation state and avoids duplicating header/logout chrome across feature pages. Driving topbar breadcrumbs from route `data['breadcrumb']` and sidebar items from the current role prevents broken links (e.g., `/admin/classrooms` is omitted until an admin classrooms route exists).

**Decision:** Manage sidebar visibility with separate desktop (`desktopNavOpen`, persisted in `localStorage` under `icourses.navOpen` guarded by `isPlatformBrowser`) and mobile (`mobileNavOpen`, off-canvas drawer below `850px` with backdrop, `Escape` key, and auto-close on navigation) signals.

**Why:** Desktop users benefit from collapsing the sidebar to reclaim horizontal space and keeping that preference across reloads, while mobile users need an overlay drawer that starts closed so it does not obstruct content or trap focus when resizing across the `850px` breakpoint.

