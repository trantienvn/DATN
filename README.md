# AI Online Examination System

Foundation workspace for the online multiple-choice examination system. Current scope is PostgreSQL, authentication, user administration, and role-based dashboards; classroom/exam business modules and the AI agent are intentionally not implemented.

## Requirements

- Node.js 22 LTS
- pnpm 9.15.0 (Corepack supported)
- Docker Desktop / Docker Engine with Compose

## Local setup

```powershell
Copy-Item .env.example .env
pnpm install
docker compose up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The API listens on `http://localhost:3000`; Swagger UI is at `http://localhost:3000/api/docs`. The Angular app is at `http://localhost:4200`.

Configure `DATABASE_URL`, `JWT_SECRET` (at least 16 characters), `JWT_EXPIRES_IN`, `PORT`, and `CORS_ORIGIN` in `.env`. `docker-compose.yml` runs PostgreSQL 16 only and is intended for development.

## Development accounts

All accounts are created by the idempotent development seed. Use these credentials only in local development:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@aoe.local` | `Admin123!` |
| Teacher | `teacher@aoe.local` | `Teacher123!` |
| Student | `student1@aoe.local` | `Student123!` |
| Student | `student2@aoe.local` | `Student123!` |
| Student | `student3@aoe.local` | `Student123!` |

The seeded classroom join code is `DEMK2ABC` (eight characters, excluding look-alike letters and digits).

## Commands

- `pnpm dev` — start API and Angular dev servers
- `pnpm build` — build validation, API, and web projects
- `pnpm test` — run API integration tests (requires a migrated PostgreSQL database)
- `pnpm lint` — lint/type-check all workspace projects
- `pnpm db:migrate` — apply committed Prisma migrations
- `pnpm db:migrate:dev` — create/apply migrations during development
- `pnpm db:seed` — seed the development accounts, classroom, enrollments, and chapters
- `pnpm db:reset` — reset the development database and reapply migrations

## API routes

All API responses use `{ "data": ... }` for successful results and `{ "error": { "code", "message", "details?" } }` for errors. API authorization is enforced server-side. `POST /auth/logout` is stateless: clients discard the token; see [architecture decisions](docs/decisions.md).

- `GET /health`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout` (authenticated)
- `GET /api/v1/auth/me` (authenticated)
- `PATCH /api/v1/auth/password` (authenticated)
- `GET /api/v1/users` (ADMIN)
- `POST /api/v1/users` (ADMIN)
- `PATCH /api/v1/users/:id` (ADMIN)

## Web token storage

The SPA stores the JWT in `sessionStorage` (one browser tab session) and keeps user/session state in Angular signals in memory. See [architecture decisions](docs/decisions.md).
