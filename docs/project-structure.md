# Project structure

```text
.
├── apps/
│   ├── api/                 # Express + Prisma API
│   │   └── src/
│   │       ├── config/
│   │       ├── lib/
│   │       ├── middlewares/
│   │       ├── modules/
│   │       │   ├── auth/
│   │       │   └── users/
│   │       └── app/
│   └── web/                 # Angular SPA
│       └── src/
│           ├── app/
│           │   ├── core/
│           │   ├── shared/
│           │   ├── layouts/
│           │   └── features/
│           └── environments/
├── packages/
│   └── validation/          # Shared Zod schemas
├── database/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── docs/
├── storage/                 # Local file uploads (gitignored)
├── docker-compose.yml
└── package.json
```

## Module layout (`apps/api`)

Each domain module under `src/modules/<name>/` may include:

- `*.routes.ts` — route wiring
- `*.controller.ts` — HTTP adapters only
- `*.service.ts` — business rules and permission checks
- `*.repository.ts` — Prisma access only
- `*.validation.ts` — Zod request schemas

Authorization is enforced on the API. Angular guards only control navigation.
