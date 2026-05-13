# CLAUDE.md — Builder Agent Instructions

> Compact pointer to the spec. Read this first; consult the numbered docs as needed.

## Project

**Lab Bioquímico** — web-based clinical laboratory management system for a new lab in Santa Fe, Argentina. NBU-based pricing, IAPOS + private workflows, signed PDF reports.

## Repository Shape

This is a **pnpm + Turborepo monorepo**. See ADR-011 in [`docs/02-STACK.md`](./docs/02-STACK.md) and the layout in [`docs/03-ARCHITECTURE.md`](./docs/03-ARCHITECTURE.md).

- `apps/web/` — Next.js admin (Phase 0–4). Only app in V1.
- `packages/{domain,db,auth,pdf,validators,config}` — shared libraries imported via `@lab/*`.
- `apps/portal/` (Phase 7), `apps/api/` + `apps/mobile/` (Phase 9), `apps/afip-worker/` (Phase 5), `apps/hl7-listener/` (Phase 6) — added as their phase ticks in.

Dependency direction is one-way: `apps/* → packages/*`. Packages never import from apps. Cross-package imports use `@lab/*`, never relative paths.

## Where Things Live

| Need | Read |
|---|---|
| What we're building & why | [`docs/00-OVERVIEW.md`](./docs/00-OVERVIEW.md) |
| Client context, users, constraints | [`docs/01-CONTEXT.md`](./docs/01-CONTEXT.md) |
| Tech choices + ADRs | [`docs/02-STACK.md`](./docs/02-STACK.md) |
| System architecture, folder layout, request flows | [`docs/03-ARCHITECTURE.md`](./docs/03-ARCHITECTURE.md) |
| Database schema, NBU pricing engine | [`docs/04-DATA-MODEL.md`](./docs/04-DATA-MODEL.md) |
| Server Actions, route handlers, payloads | [`docs/05-API-CONTRACTS.md`](./docs/05-API-CONTRACTS.md) |
| Design system, screens, components | [`docs/06-UI-UX.md`](./docs/06-UI-UX.md) |
| Hosting, CI/CD, observability, backups, cost | [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md) |
| Auth, RLS, compliance, threat model | [`docs/08-SECURITY.md`](./docs/08-SECURITY.md) |
| Coding conventions and do's/don'ts | [`docs/09-RULES.md`](./docs/09-RULES.md) |
| Open gaps, decisions, gotchas | [`docs/10-MEMORY.md`](./docs/10-MEMORY.md) |
| Phased plan and milestones | [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md) |

## Hard Constraints (do not violate)

1. **No JS `number` for money.** Use `numeric(12,2)` in DB, `decimal.js` in code, string on wire. See `docs/09-RULES.md`.
2. **No public APIs in V1.** Server Actions only. See `docs/05-API-CONTRACTS.md`.
3. **RLS is mandatory for every new table.** Hiding UI is not security. See `docs/08-SECURITY.md`.
4. **No PHI / PII in logs.** Sentry, Axiom, and PostHog all sanitize. See `docs/08-SECURITY.md`.
5. **Order/Practice snapshot fields are immutable after creation.** Historical orders must reproduce identically forever. See `docs/04-DATA-MODEL.md`.
6. **Schema changes via Drizzle migrations.** Forward-only, expand-then-contract for destructive changes. See `docs/07-INFRASTRUCTURE.md`.
7. **Spanish UI, English code, English docs.** Always. See `docs/09-RULES.md`.

## Authorization Model (memorize)

Three roles: `admin`, `recepcion`, `bioquimico`. Stored in `auth.users.app_metadata.role`. Enforced in two layers: Server Action wrapper (`zact()`) and RLS policies. See the authorization matrix in `docs/05-API-CONTRACTS.md`.

## Open Gaps Right Now

See `docs/10-MEMORY.md`. The blocking ones for go-live:
- **GAP-01:** legal titularity of the lab → blocks PDF header.
- **GAP-02:** UB values per insurer → blocks pricing.

Do not invent values for these. Ask, or use clearly-marked placeholder data in seed scripts.

## Working Style

- **Default to RSC** in Next.js App Router. Client component only when state/refs/effects are needed.
- **Read before you write.** This spec is the source of truth. Update `docs/10-MEMORY.md` if you deviate.
- **One concern per PR.** Schema changes in their own PR (label `db-migration`).
- **Tests for money and PHI paths are non-negotiable.**
- **Delete dead code aggressively.** No "just in case" abstractions.
- **Respect the monorepo boundary.** Domain/SQL/decimal logic goes in `packages/*`, never inline in `apps/web/server-actions/*`. Cross-package imports use `@lab/*`.

## How to Add a Feature

1. Find the relevant doc (likely `docs/05-API-CONTRACTS.md` or `docs/04-DATA-MODEL.md`).
2. If the change extends what's there, update the doc in the same PR.
3. If the change conflicts, raise it in `docs/10-MEMORY.md` and discuss with the architect before implementing.
4. Write the Zod schema first, then the Server Action handler, then the UI.
5. Add a unit test for the domain logic and an e2e for the user flow.

## Phase Order

We are in **Phase 0 → 1** at this point in time. Build the foundation, then the demo slice. Do not skip ahead. See `docs/11-ROADMAP.md`.

## When Stuck

- Domain question (pricing, NBU rules, clinical norms): consult `docs/04-DATA-MODEL.md` and the NBU PDFs in source. Ask the client through the architect; don't invent.
- Architecture question: re-read `docs/03-ARCHITECTURE.md`. Most answers are there.
- "Can I add this library?": no, by default. Justify against `docs/02-STACK.md` choices.
- "Is this the right pattern?": check `docs/09-RULES.md`. If not covered, default to "simpler is better".

## Anti-Patterns to Spot in Code Review

- `Number(value)` or `+value` on anything that came from a money column.
- Server Action without `zact()` wrapper.
- New table without RLS policies.
- `useEffect` to fetch data in a client component (use Server Components instead).
- `any` or `as` casts without a comment justifying.
- Inline magic numbers / strings (extract to constants).
- A component over 300 lines (split it).
- Logging payloads that contain DNI, name, email, results, or diagnosis.
- A `packages/*` file importing from `apps/*`, or a cross-package relative path (`../../packages/...`). Use `@lab/*`.
- Business logic, SQL, or `Decimal` arithmetic inside `apps/web/server-actions/*` — that's `@lab/domain` or `@lab/db` territory.

## Done = Shipped

A feature is done when it's merged, deployed to staging, manually verified on the affected screens, and `docs/10-MEMORY.md` reflects any decisions made along the way. CI green ≠ done.
