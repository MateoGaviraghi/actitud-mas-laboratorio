# lab-back

Clinical laboratory management system — **backend** (API server). Companion repos:

- [`lab-front`](../lab-front) — Next.js admin UI
- [`lab-shared`](../lab-shared) — Zod schemas, TS types, constants

> The full project spec lives in [`docs/`](./docs). Start with [`CLAUDE.md`](./CLAUDE.md).

## Stack

Hono (HTTP) · tRPC (RPC) · Drizzle ORM · Supabase (Postgres + Auth + Storage) · @react-pdf/renderer · decimal.js · Biome · Vitest.

See [`docs/02-STACK.md`](./docs/02-STACK.md) for full rationale and ADRs.

## Prerequisites

- Node ≥ 20.11.0
- pnpm ≥ 9.0.0 (`corepack enable`)
- `lab-shared` cloned as a sibling directory (`../lab-shared`)

## Commands

```bash
pnpm install            # install deps (resolves @lab/shared from ../lab-shared)
pnpm dev                # tsx watch src/main.ts → http://localhost:4000
pnpm build              # tsc → dist/
pnpm start              # node dist/main.js
pnpm typecheck
pnpm lint
pnpm test               # vitest
pnpm db:generate        # drizzle-kit generate
pnpm db:push            # apply schema to local DB
pnpm db:studio          # drizzle studio
```

## Environment

Copy `.env.example` to `.env` and fill in the values. See [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md) for the full env contract.

## Layout

```
src/
├── main.ts                Hono entrypoint
├── trpc/
│   ├── init.ts            tRPC server, protectedProcedure, requireAction
│   └── context.ts         Context (db, session)
├── routers/               tRPC procedures grouped by domain
├── db/                    Drizzle schema, queries, admin client
├── domain/                Pricing, money, status FSM, ref ranges
├── pdf/                   @react-pdf templates
├── auth/                  JWT verification, role policies
└── config/                env, feature flags
drizzle/migrations/        SQL migrations (generated)
docs/                      Spec (00-OVERVIEW … 11-ROADMAP)
```

## Phase

We are in **Phase 0 → 1**. See [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md).
