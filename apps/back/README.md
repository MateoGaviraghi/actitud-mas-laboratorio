# @actitud/back

Backend (API server) del laboratorio Actitud+. Workspace dentro del monorepo [`actitud-mas-laboratorio`](../../).

> Spec completa: [`docs/`](./docs). Empezá por [`../docs/12-COLLABORATING.md`](../../apps/back/docs/12-COLLABORATING.md) si sos un dev nuevo.

## Stack

Hono (HTTP) · tRPC (RPC) · Drizzle ORM · Supabase (Postgres + Auth + Storage) · @react-pdf/renderer · decimal.js · Biome · Vitest.

Ver [`docs/02-STACK.md`](./docs/02-STACK.md) para rationale y ADRs.

## Comandos

Desde la **raíz del monorepo**:

```bash
pnpm back:dev                       # tsx watch → http://localhost:4000
pnpm --filter @actitud/back build   # tsc → dist/
pnpm --filter @actitud/back start   # node dist/main.js
pnpm --filter @actitud/back typecheck
pnpm --filter @actitud/back test
pnpm --filter @actitud/back db:generate    # drizzle-kit generate
pnpm --filter @actitud/back db:push
pnpm --filter @actitud/back db:studio
```

O desde `apps/back/`:

```bash
pnpm dev
pnpm build
pnpm start
# ...
```

## Variables de entorno

Copiá `.env.example` a `.env` y completá los valores. Spec completa en [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md). Quick reference en [`docs/12-COLLABORATING.md`](./docs/12-COLLABORATING.md) sección 5.

## `@lab/shared`

Se referencia con `workspace:*` — pnpm lo resuelve directo desde `packages/shared/` sin registry, sin auth, sin nada. Cualquier cambio que hagas en `packages/shared/src/...` se ve inmediatamente acá.

## Layout

```
src/
├── main.ts                Hono entrypoint
├── trpc/
│   ├── init.ts            tRPC server, protectedProcedure, requireAction
│   └── context.ts         Context (db, session)
├── routers/               appRouter + dominio (patients, orders, results, reports, lab-config, users, insurers, doctors, practices)
├── db/
│   ├── client.ts          Drizzle client (singleton)
│   ├── admin.ts           Supabase service_role client
│   ├── schema/            Tablas (patient, insurer, ub_value, practice, order, order_practice, result, lab_config, user, etc.)
│   └── queries/           Typed query helpers
├── domain/
│   ├── money/             decimal.js con HALF_UP
│   ├── pricing/           NBU engine
│   ├── status/            Order status FSM
│   └── validation/        Reference-range flag computation
├── pdf/                   @react-pdf templates + render
├── auth/                  Supabase JWT verification, role matrix
└── config/                env (Zod), feature flags
drizzle/migrations/        SQL migrations generadas por drizzle-kit
docs/                      Canonical project spec (00-OVERVIEW … 12-COLLABORATING)
```

## Phase

**Phase 0 → 1.** Ver [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md).
