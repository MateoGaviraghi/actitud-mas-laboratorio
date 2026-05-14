# 03 — Architecture

> System topology, service boundaries, data flow, and runtime model.

## High-Level Diagram

```
                  ┌──────────────────────────────────────┐
                  │             User Browser             │
                  │   (Chrome/Edge on Windows desktop)   │
                  └────────────────┬─────────────────────┘
                                   │ HTTPS
                                   │
                  ┌────────────────▼─────────────────────┐
                  │      Vercel Edge / Node Runtime      │
                  │  Next.js 15 (App Router, RSC, SA)    │
                  │                                      │
                  │  ┌────────────┐  ┌────────────────┐ │
                  │  │   Pages    │  │ Server Actions │ │
                  │  │  (RSC+RCC) │  │   (mutations)  │ │
                  │  └─────┬──────┘  └────────┬───────┘ │
                  │        │                  │         │
                  │  ┌─────▼──────────────────▼───────┐ │
                  │  │      Data Access Layer         │ │
                  │  │       (Drizzle ORM)            │ │
                  │  └─────┬──────────────────────────┘ │
                  │        │                            │
                  │  ┌─────▼─────────────────────────┐  │
                  │  │     PDF Renderer Service      │  │
                  │  │     (@react-pdf/renderer)     │  │
                  │  └───────────────────────────────┘  │
                  └──┬──────────────┬─────────────┬─────┘
                     │              │             │
            ┌────────▼──────┐  ┌────▼─────┐  ┌────▼─────────┐
            │   Supabase    │  │  Resend  │  │   Sentry     │
            │ ┌───────────┐ │  │ (email)  │  │ (errors)     │
            │ │  Postgres │ │  └──────────┘  └──────────────┘
            │ │   + RLS   │ │
            │ ├───────────┤ │  ┌──────────┐  ┌──────────────┐
            │ │   Auth    │ │  │ PostHog  │  │  Axiom       │
            │ ├───────────┤ │  │(product) │  │ (app logs)   │
            │ │  Storage  │ │  └──────────┘  └──────────────┘
            │ └───────────┘ │
            └───────────────┘
```

## Layered Model

```
┌────────────────────────────────────────────────────────────┐
│ Presentation: React Server Components + Client Components   │
│   - Page layouts, navigation, forms, tables, dialogs        │
│   - Tailwind + shadcn/ui                                    │
├────────────────────────────────────────────────────────────┤
│ Application: Server Actions + Route Handlers                │
│   - Use-cases (createOrder, generatePdfReport, …)           │
│   - Input validation (Zod), authorization (role gate)       │
├────────────────────────────────────────────────────────────┤
│ Domain: Pure functions, no I/O                              │
│   - NBU pricing engine, money math, business rules          │
│   - Reference value validator, urgency rules                │
├────────────────────────────────────────────────────────────┤
│ Data Access: Drizzle queries                                │
│   - Typed repositories, query builders                      │
├────────────────────────────────────────────────────────────┤
│ Infrastructure: Supabase, Resend, Sentry, PostHog           │
│   - Adapter clients, env-gated singletons                   │
└────────────────────────────────────────────────────────────┘
```

**Rule:** dependencies only point *down*. The domain layer is pure TypeScript and unit-testable in isolation.

## Repository Layout (monorepo)

The codebase is a pnpm workspace orchestrated by Turborepo. See ADR-011 for the rationale. Top-level structure:

```
lab-bioquimico/
├── apps/
│   └── web/                         ← Next.js admin (Phase 0-4)
├── packages/
│   ├── domain/                      ← NBU pricing, money, status FSM, ref ranges
│   ├── db/                          ← Drizzle schema, migrations, typed queries
│   ├── auth/                        ← Supabase helpers, zact() wrapper
│   ├── pdf/                         ← @react-pdf templates
│   ├── validators/                  ← Zod schemas (cross-surface)
│   └── config/                      ← env, feature flags, constants
├── tooling/
│   ├── biome/                       ← shared Biome config
│   ├── tsconfig/                    ← base tsconfigs (base, nextjs, library)
│   └── ci/                          ← reusable GitHub Actions workflows
├── docs/                            ← spec files (00-OVERVIEW … 11-ROADMAP)
├── pnpm-workspace.yaml
├── turbo.json
└── package.json                     ← workspace root
```

Future apps materialize as their phase ticks in: `apps/portal/` (Phase 7), `apps/api/` (when mobile lands), `apps/afip-worker/` (Phase 5), `apps/hl7-listener/` (Phase 6). The shared `apps/ui/` package emerges when a second app needs the same UI primitives.

### `apps/web/` internal layout

```
apps/web/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── forgot-password/
│   ├── (app)/
│   │   ├── layout.tsx               ← sidebar + topbar shell
│   │   ├── page.tsx                 ← dashboard
│   │   ├── ordenes/
│   │   │   ├── page.tsx             ← list
│   │   │   ├── nueva/page.tsx       ← order entry
│   │   │   ├── [id]/page.tsx        ← detail
│   │   │   ├── [id]/resultados/page.tsx
│   │   │   └── [id]/informe/page.tsx
│   │   ├── pacientes/
│   │   ├── practicas/
│   │   ├── obras-sociales/
│   │   ├── reportes/
│   │   └── admin/{usuarios,config-lab,valor-ub}/
│   └── api/
│       ├── pdf/[id]/route.ts        ← signed-url PDF stream
│       ├── webhooks/resend/route.ts
│       └── healthz/route.ts
├── components/
│   ├── ui/                          ← shadcn primitives (web-local for now)
│   ├── domain/                      ← NBUGrid, PatientCombobox, MoneyDisplay
│   └── layout/                      ← Sidebar, Topbar, CommandPalette
├── server-actions/                  ← thin entrypoints; import @lab/domain + @lab/db
│   ├── orders.ts
│   ├── patients.ts
│   ├── practices.ts
│   └── reports.ts
├── email/
│   └── templates/                   ← React Email templates (web-specific)
├── tests/
│   ├── unit/
│   └── e2e/
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

### `packages/*` internal layout

```
packages/
├── domain/
│   ├── src/
│   │   ├── pricing/                 ← NBU calc, urgency, special acts
│   │   ├── money/                   ← decimal helpers
│   │   ├── status/                  ← order status FSM, canTransition()
│   │   └── validation/              ← reference value rules
│   └── package.json                 ← name: "@lab/domain"
├── db/
│   ├── src/
│   │   ├── schema/                  ← Drizzle table definitions
│   │   ├── queries/                 ← typed repos (orders, patients, …)
│   │   ├── admin.ts                 ← service_role client (lint-restricted)
│   │   └── index.ts                 ← public exports
│   ├── drizzle/migrations/          ← SQL migrations
│   └── package.json                 ← name: "@lab/db"
├── auth/
│   ├── src/
│   │   ├── zact.ts                  ← Server Action wrapper
│   │   ├── session.ts               ← getUser, requireRole
│   │   └── policies.ts              ← role matrix helpers
│   └── package.json                 ← name: "@lab/auth"
├── pdf/
│   ├── src/
│   │   ├── templates/informe.tsx
│   │   ├── templates/presupuesto.tsx
│   │   └── fonts/                   ← bundled font files (no Google Fonts URL)
│   └── package.json                 ← name: "@lab/pdf"
├── validators/
│   ├── src/
│   │   ├── orders.ts
│   │   ├── patients.ts
│   │   ├── practices.ts
│   │   └── shared/                  ← DNI, money string, dates
│   └── package.json                 ← name: "@lab/validators"
└── config/
    ├── src/
    │   ├── env.ts                   ← typed env via Zod
    │   ├── feature-flags.ts
    │   └── constants.ts
    └── package.json                 ← name: "@lab/config"
```

### Dependency rule (enforced in CI)

Dependencies point one way: `apps/* → packages/*`. Packages may not import from apps. Among packages, the allowed graph is:

```
validators        (no deps)
config            (no deps)
domain            → validators
db                → domain, validators, config
auth              → db, config
pdf               → domain, db
```

Cycles are prohibited. A package that needs to evolve in lockstep with another is a sign they should merge.

## Runtime Topology

- **Vercel** runs Next.js. Routes default to Node.js runtime; static assets cached at edge.
- **PDF generation** runs in the Node runtime (not edge — @react-pdf/renderer needs Node APIs). Targets ~1–2s per PDF.
- **Supabase** hosts Postgres + Auth + Storage in `us-east-1` (closest free region to AR; latency ~150ms — acceptable for non-realtime UX).
- **Long-term consideration**: migrate Supabase project to `sa-east-1` (São Paulo) once on Pro tier — drops latency below 80ms.

## Request Flow Examples

### 1. Recepcionista creates an order

```
Browser ──POST(Server Action: createOrder)──▶ Next.js
                                                │
                                                ├─ Zod parse input
                                                ├─ Auth check (must be recepcion|admin)
                                                ├─ Domain: NBU price calc per line
                                                ├─ Drizzle: INSERT orden + orden_practica
                                                │   (single transaction; on conflict rollback)
                                                ├─ revalidatePath('/ordenes')
                                                └─ Return { ok, orderId }
Browser receives → optimistic UI confirms → routes to /ordenes/[id]
```

### 2. Bioquímico signs and emits the report PDF

```
Browser ──POST(Server Action: emitReport)──▶ Next.js
                                                │
                                                ├─ Auth: bioquimico|admin only
                                                ├─ Load order + results + lab config
                                                ├─ @react-pdf/renderer
                                                │   → buffer
                                                ├─ Upload to Supabase Storage (private)
                                                │   path: reports/{labId}/{year}/{orderId}.pdf
                                                ├─ Update orden SET status='emitida', pdf_path=…
                                                ├─ Insert audit_log row
                                                └─ Return { ok, signedUrl (15 min TTL) }
```

### 3. Patient receives PDF link via email (V1.1)

Email send is queued via a Vercel Cron + Supabase status table. Resend webhook reports delivery; failures retry up to 3× then surface in admin dashboard.

## Concurrency & Locks

- Order numbers (`protocolo`) are issued from a Postgres sequence — no collision possible.
- Pessimistic locks are not needed at 1–2 concurrent users; relying on Postgres serializable transactions for order finalization is enough.
- Optimistic UI on the client; rollback on server-action error.

## Caching Strategy

| Surface | Strategy | TTL |
|---|---|---|
| NBU catalog page | RSC + `unstable_cache` keyed by version | 1 hour |
| UB values per insurer | `unstable_cache` keyed by insurer id | 1 hour, invalidated on admin update |
| Patient search | No cache (always fresh) | — |
| Order detail | `unstable_cache` keyed by order id | invalidated by order mutations |
| PDF signed URLs | Generated on demand, 15-min TTL | not cached |

## Observability

- **Sentry** captures uncaught exceptions and Server Action errors with PII scrubbing.
- **Axiom** ingests structured logs (`level, event, userId, orderId, durationMs`).
- **PostHog** records frontend events for funnel analysis (which step of order entry has the most drop-off).
- **Better Stack** pings `/api/healthz` every minute; alerts owner on failure.

## Failure Modes & Resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Supabase outage | health probe + 5xx from queries | Read-only fallback banner, queue mutations client-side, retry on recovery |
| Vercel deploy issue | preview env, smoke tests | Instant rollback to last known good deploy |
| PDF render failure | Sentry alert | Retry once; on second failure, surface to user, log incident |
| Resend bounce | webhook event | Mark order as `email_failed`, allow manual re-send |
| RLS policy regression | unit + e2e tests | RLS test suite (`tests/db/policies.test.ts`) runs in CI |

## Why a modular monorepo, not microservices

This is one bounded context (lab operations) with one team and one client. Splitting into microservices with separate repos buys nothing here and costs latency, deployment complexity, and operational overhead.

What we do instead:

- **One repo, multiple apps (when justified).** Phase 0 ships one `apps/web/`. As phases tick in, additional surfaces (`apps/portal/` for patients, `apps/api/` for mobile, `apps/afip-worker/`, `apps/hl7-listener/`) are added as folders, not as new repositories. Each is deployable independently to its own platform (Vercel for Next.js apps, Fly.io / Railway for workers and listeners) without leaving the monorepo.
- **Domain isolated in `packages/`.** Pricing, schema, validators, auth helpers, and PDF templates live in shared packages. Any app — admin, portal, API, worker — imports them as TypeScript source. No npm publishing step, no codegen, no version drift.
- **Single dependency graph and CI.** Schema change + server action + UI ship in one atomic PR. Turborepo caches per-package build/lint/test, so growth doesn't slow CI proportionally.
- **Extraction is cheap when justified.** The day a `packages/*` needs to be open-sourced, sold separately, or owned by a different team, it lifts out as its own repo with a `package.json` already in place. We're not buying the cost of split today for an option we'd buy cheaply later.
