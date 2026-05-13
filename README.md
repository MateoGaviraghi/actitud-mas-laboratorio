# Lab Bioquímico

Clinical laboratory management system. Monorepo (pnpm + Turborepo).

> Full project specification lives in [`docs/`](./docs). Start with [`CLAUDE.md`](./CLAUDE.md) for the high-level pointer.

## Stack

Next.js 15 (App Router · RSC · Server Actions) · TypeScript strict · Tailwind v4 · shadcn/ui · Supabase (Postgres + Auth + Storage) · Drizzle ORM · @react-pdf/renderer · decimal.js · Biome · Vitest · Playwright.

See [`docs/02-STACK.md`](./docs/02-STACK.md) for full rationale and ADRs.

## Layout

```
apps/
  web/                  Next.js admin (Phase 0–4)
packages/
  config/               env, feature flags, constants
  validators/           Zod schemas (cross-surface)
  domain/               pricing, money, status FSM, ref ranges
  db/                   Drizzle schema, migrations, typed queries
  auth/                 Supabase helpers, zact() wrapper, role policies
  pdf/                  @react-pdf templates
tooling/
  tsconfig/             base / library / nextjs tsconfigs
docs/                   spec
```

Dependency direction is one-way: `apps/* → packages/*`. Packages never import from apps.

## Prerequisites

- Node ≥ 20.11.0
- pnpm ≥ 9.0.0 (`corepack enable` if you don't have it)

## Commands

```bash
pnpm install                  # install all workspace deps
pnpm dev                      # run all apps in dev mode
pnpm dev --filter @lab/web    # run only the web app
pnpm build                    # build everything (turbo cache)
pnpm typecheck                # tsc --noEmit across the workspace
pnpm check                    # biome lint + format check
pnpm check:fix                # autofix what's autofixable
pnpm test                     # vitest run across packages
```

## Environment

Copy `apps/web/.env.example` to `apps/web/.env.local` and fill in the values. See [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md) for the full env contract.

## Phase

We are in **Phase 0 → 1**. See [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md).
