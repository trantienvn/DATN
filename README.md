# AI Online Examination System

Teachers manage classrooms, documents and question banks. The AI assistant proposes questions, assembles exams and prepares assignments. Teachers confirm exams and publication separately. Students join by code, take timed exams with autosave and review graded work. The API enforces ownership, roles, deadlines and grading.

```mermaid
flowchart LR
    Browser -->|HTTPS| Proxy[Nginx proxy]
    Proxy -->|SPA| Web[Nginx + Angular 20]
    Proxy -->|REST and SSE| API[Node 22 + Express]
    API -->|Prisma| DB[(PostgreSQL 16)]
    API --> Files[(Document volume)]
    API --> Agent[Teacher agent]
    Agent -->|stream| Model[OpenAI-compatible API]
    Agent -->|validated tools| API
```

## Local quick start

Install Git, recent Node 22 LTS (22.13+), pnpm 9.15.0 (`npm install -g pnpm@9.15.0`) and Docker with Compose v2.24 or newer. From a fresh checkout:

```sh
cp .env.example .env
docker compose up -d --wait
pnpm install --frozen-lockfile
pnpm --filter @icourses/validation build
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open [Angular](http://localhost:4200), [API health](http://localhost:3000/health) or [Swagger UI](http://localhost:3000/api/docs). Development Compose runs only PostgreSQL on loopback. Installation generates Prisma Client. Rebuild the shared validation package after editing it. For AI chat set `LLM_API_KEY` and the model and endpoint in `.env`, then restart the API. No key is needed for other local features or tests.

Development only: `admin@icourses.local` / `Admin123!`, `teacher@icourses.local` / `Teacher123!`, `student1@icourses.local` through `student3@icourses.local` / `Student123!`. Class code: `DEMK2ABC`. Never run this seed on production: it resets passwords.

- `pnpm db:seed:demo --confirm-demo` adds a separate [defense dataset and accounts](docs/operations/deploy.md#demo). Omit this on real systems.
- `pnpm test` runs API tests against a migrated **development** database with the development seed. Tests write data. `pnpm lint` type-checks the workspace and lints the API. `pnpm build` produces production builds; Angular then expects same-origin `/api/v1`.
- `pnpm db:generate` regenerates Prisma Client. `pnpm db:migrate:dev` creates development migrations. `pnpm db:reset` is destructive.

## Documentation

- [Single VPS deployment, HTTPS, backups, recovery and smoke tests](docs/operations/deploy.md) — use `.env.prod` and `docker-compose.prod.yml`, not the development commands above.
- [Hướng dẫn giảng viên](docs/guides/teacher.md) · [Hướng dẫn sinh viên](docs/guides/student.md)
- [Architecture decisions](docs/decisions.md) · [Agent specification](docs/dac-ta-agent.md) · [Project structure](docs/project-structure.md)
