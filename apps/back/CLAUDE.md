# CLAUDE.md — Builder Agent Instructions (@lab/back)

> Compact pointer to the spec. Read this first; consult the numbered docs as needed.

## Project

**Lab Bioquímico Platform** — web-based clinical laboratory management system for clinical labs in Argentina. NBU-based pricing, IAPOS + private workflows, signed PDF reports. The system is **multi-tenant ready**: every lab-specific value (legal name, CUIT, address, logo, signing professional) lives in `lab_config` and is editable from `/admin/config-lab`. To stand up a new lab, fork this repo (or "Use this template" on GitHub), create a fresh Supabase project + Vercel + Railway, and edit `lab_config` with the new client's data. No code changes needed.

## Repository Layout (monorepo)

This is the **back workspace** of the monorepo `actitud-mas-laboratorio`:

```
actitud-mas-laboratorio/
├── apps/
│   ├── back/                  ← THIS WORKSPACE. Hono + tRPC + Drizzle.
│   └── front/                 ← Next.js 16 admin UI. Consumes back via tRPC.
└── packages/
    └── shared/                ← Zod schemas, TS types, constants. Imported by both apps.
```

Dependency direction:
- `@lab/back` and `@lab/front` both depend on `@lab/shared` (the package in `packages/shared`) via **pnpm workspace protocol** (`workspace:*`).
- `@lab/front` calls `@lab/back` over HTTP/tRPC.
- `@lab/shared` depends on no one.

See [`docs/02-STACK.md`](./docs/02-STACK.md) ADR-011 for the original rationale (the project started as three repos and was merged into a monorepo).

## How `@lab/shared` works

The package is **co-located** in `packages/shared/`. Both consumers reference it with `"@lab/shared": "workspace:*"` in their `package.json`. pnpm symlinks the workspace folder into `node_modules` of each consumer at install time.

**A change in `packages/shared/src/...` is visible immediately** in back and front — no publish, no `pnpm update`, no version bumps. The cost is that you must have the monorepo checked out (which is the default; there is no other way to work).

If you ever consider splitting `@lab/shared` back out into its own package on a registry, see the git history before mid-2026 — we tried that and it added complexity not worth it for a 2–3 dev team.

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
