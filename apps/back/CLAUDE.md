# CLAUDE.md — Builder Agent Instructions (lab-back)

> Compact pointer to the spec. Read this first; consult the numbered docs as needed.

## Project

**Lab Bioquímico** — web-based clinical laboratory management system for a new lab in Santa Fe, Argentina. NBU-based pricing, IAPOS + private workflows, signed PDF reports.

## Repository Layout (three repos)

This is the **backend** repo. The project is split across three sibling repos:

```
Desktop/
├── lab-back/                     ← THIS REPO. Hono + tRPC + Drizzle. Source of truth for API + schema + docs.
├── lab-front/                    ← Next.js 15 admin UI. Consumes lab-back via tRPC.
└── lab-shared/                   ← Zod schemas, TS types, constants. Imported by both.
```

Dependency direction:
- `lab-back` and `lab-front` both depend on `lab-shared` via **GitHub Packages registry** (`@mateogaviraghi/lab-shared`, aliased to `@lab/shared` in `package.json`).
- `lab-front` calls `lab-back` over HTTP/tRPC.
- `lab-shared` depends on no one.

See [`docs/02-STACK.md`](./docs/02-STACK.md) ADR-011 for the rationale.

## ⚠️ REGLA ESTRICTA — `@lab/shared` viene del registry, NO del filesystem

> **No reviertas esto a `file:../lab-shared` jamás.** Rompe Docker, Railway, Vercel y a cualquier otro dev.

- `lab-shared` se publica automáticamente a **GitHub Packages** en cada push a `main` (workflow `Publish to GitHub Packages`). Cada publish bumpea patch automático.
- `lab-back` y `lab-front` lo declaran como `"@lab/shared": "npm:@mateogaviraghi/lab-shared@^0.1.0"` — alias `npm:` que mantiene los imports `from '@lab/shared/...'` intactos.
- Para `pnpm install` funciona necesitás un **`NPM_TOKEN`** (PAT con scope `read:packages`).
- Cuando cambies algo en `lab-shared`, después corré `pnpm update @lab/shared` en este repo y en `lab-front`, y commiteá el `pnpm-lock.yaml` actualizado.

Setup completo en `README.md` (sección "REGLA ESTRICTA"). Railway necesita `NPM_TOKEN` como **build arg**, Vercel como **env var del proyecto**.

## Where Things Live

| Need | Read |
|---|---|
| What we're building & why | [`docs/00-OVERVIEW.md`](./docs/00-OVERVIEW.md) |
| Client context, users, constraints | [`docs/01-CONTEXT.md`](./docs/01-CONTEXT.md) |
| Tech choices + ADRs | [`docs/02-STACK.md`](./docs/02-STACK.md) |
| System architecture, request flows | [`docs/03-ARCHITECTURE.md`](./docs/03-ARCHITECTURE.md) |
| Database schema, NBU pricing engine | [`docs/04-DATA-MODEL.md`](./docs/04-DATA-MODEL.md) |
| tRPC procedures, payloads, auth matrix | [`docs/05-API-CONTRACTS.md`](./docs/05-API-CONTRACTS.md) |
| Design system, screens, components | [`docs/06-UI-UX.md`](./docs/06-UI-UX.md) |
| Hosting, CI/CD, observability, backups, cost | [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md) |
| Auth, RLS, compliance, threat model | [`docs/08-SECURITY.md`](./docs/08-SECURITY.md) |
| Coding conventions and do's/don'ts | [`docs/09-RULES.md`](./docs/09-RULES.md) |
| Open gaps, decisions, gotchas | [`docs/10-MEMORY.md`](./docs/10-MEMORY.md) |
| Phased plan and milestones | [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md) |
| **Team onboarding, git workflow, env setup** | [`docs/12-COLLABORATING.md`](./docs/12-COLLABORATING.md) |

## Hard Constraints (do not violate)

1. **No JS `number` for money.** Use `numeric(12,2)` in DB, `decimal.js` in code, string on wire. See `docs/09-RULES.md`.
2. **Every endpoint is a tRPC procedure.** No ad-hoc REST handlers except `/healthz` and webhooks. See `docs/05-API-CONTRACTS.md`.
3. **RLS is mandatory for every new table.** Hiding UI is not security. See `docs/08-SECURITY.md`.
4. **No PHI / PII in logs.** Sentry, Axiom, and PostHog all sanitize. See `docs/08-SECURITY.md`.
5. **Order/Practice snapshot fields are immutable after creation.** See `docs/04-DATA-MODEL.md`.
6. **Schema changes via Drizzle migrations.** Forward-only, expand-then-contract for destructive changes.
7. **Spanish UI, English code, English docs.** Always.
8. **Cross-repo type contract goes through `@lab/shared`.** Never duplicate a Zod schema between back and front.

## Authorization Model (memorize)

Three roles: `admin`, `recepcion`, `bioquimico`. Stored in `auth.users.app_metadata.role` (Supabase Auth). Enforced in two layers:
1. **tRPC `protectedProcedure` + `requireAction(...)`** in `src/trpc/init.ts` — JWT verified, role checked before handler runs.
2. **Postgres RLS policies** — defense in depth, applied per table.

Authorization matrix in `docs/05-API-CONTRACTS.md`.

## Open Gaps Right Now

See `docs/10-MEMORY.md`. Blocking ones:
- **GAP-01:** legal titularity → blocks PDF header.
- **GAP-02:** UB values per insurer → blocks pricing.

## Working Style

- **Domain logic in `src/domain/`.** SQL in `src/db/queries/`. tRPC routers in `src/routers/` are thin glue.
- **Validate every input with the Zod schema from `@lab/shared/validators`.** Same schema runs client-side in `lab-front`.
- **One concern per PR.** Schema changes in their own PR (label `db-migration`).
- **Tests for money and PHI paths are non-negotiable.**

## How to Add a Procedure

1. Add or extend the Zod schema in `lab-shared/src/validators/`.
2. Add the procedure in `lab-back/src/routers/<domain>.ts`, using `requireAction('...')` for protected actions.
3. Push business logic into `lab-back/src/domain/` if it's more than trivial.
4. Update `docs/05-API-CONTRACTS.md` with the new procedure shape.
5. Write a unit test for the domain logic.
6. Wire the call from `lab-front` (the type pipeline still needs the manual stub — see `docs/10-MEMORY.md`).

## Phase Order

**Phase 0 → 1**. See `docs/11-ROADMAP.md`.

## When Stuck

- Domain question: consult `docs/04-DATA-MODEL.md` and the NBU PDFs. Ask the client; don't invent.
- Architecture: `docs/03-ARCHITECTURE.md`.
- "Can I add this library?": no, by default. Justify against `docs/02-STACK.md`.
- "Is this the right pattern?": check `docs/09-RULES.md`.

## Anti-Patterns to Spot in Code Review

- `Number(value)` or `+value` on anything that came from a money column.
- tRPC procedure without `protectedProcedure` or `requireAction(...)` for write actions.
- New table without RLS policies.
- `any` or `as` casts without a comment justifying.
- Logging payloads that contain DNI, name, email, results, or diagnosis.
- A router file with SQL inline (push to `src/db/queries/`).
- A router file with `Decimal` math inline (push to `src/domain/`).
- A Zod schema duplicated in lab-back instead of imported from `@lab/shared/validators`.

## Done = Shipped

A feature is done when it's merged, deployed to staging (Fly.io), manually verified on `lab-front` against the staging API, and `docs/10-MEMORY.md` reflects any decisions made along the way. CI green ≠ done.
