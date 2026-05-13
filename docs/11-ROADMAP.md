# 11 — Roadmap

> Phased plan from first demo through V2. Effort estimates assume 1 senior full-stack engineer or equivalent AI agent + reviewer.

## Phases at a Glance

| Phase | Goal | Duration | Cumulative |
|---|---|---|---|
| 0 — Foundation | Monorepo, infra, schema, design system | 1 week | 1 week |
| 1 — Demo Slice | First demo: 1 order, 1 result, 1 PDF | 2 weeks | 3 weeks |
| 2 — MVP | Full order lifecycle for 1 lab in production | 3 weeks | 6 weeks |
| 3 — Polish | Reports, dashboards, admin tools | 2 weeks | 8 weeks |
| 4 — Productionization | Backup drills, monitoring, on-call, docs | 1 week | 9 weeks |
| 5 — AFIP Integration | (V2) Electronic invoicing | 3–4 weeks | post-V1 |
| 6 — LIS / HL7 | (V2) Autoanalyzer connectivity | 4–6 weeks | post-V1 |
| 7 — Patient Portal | (V2) Self-service result download | 3 weeks | post-V1 |
| 8 — Multi-tenant SaaS | (V2+) Only if a second lab signs up | refactor | post-V1 |
| 9 — Mobile | (V2) Native app via shared monorepo packages | 3–5 weeks | post-V1 |

V1 total: **~9 weeks elapsed** (assumes the architect docs are stable and the executor is uninterrupted). Effective dev time: ~180 hours.

---

## Phase 0 — Foundation (Week 1)

**Goal:** three repos scaffolded and green, schema first cut applied, CI green.

### Deliverables
- **Three GitHub repos** with branch protection on `main`: `lab-back`, `lab-front`, `lab-shared`.
- **lab-shared:** Zod schemas (`patients`, `orders`, `practices`, `shared/primitives`), TS types, constants. `pnpm typecheck` and `pnpm lint` pass.
- **lab-back:** Hono entrypoint (`src/main.ts`), tRPC server with `protectedProcedure` + `requireAction()`, Supabase JWT verification, Drizzle schema reflecting `04-DATA-MODEL.md` (first cut: `patient` + enums), domain layer (money, pricing, status FSM, ref-range flagger) covered by Vitest. `/healthz` endpoint. Dockerfile + fly.toml for Fly.io deploy.
- **lab-front:** Next.js 15 + TypeScript strict + Tailwind v4 + Biome. tRPC React client provider wired to `${NEXT_PUBLIC_API_URL}/trpc`, Supabase browser client for auth, headers send `Authorization: Bearer <jwt>`. shadcn/ui base primitives (`Button`, `Input`, `Dialog`, `Toast`, `DropdownMenu`) themed with project tokens.
- **Spec docs live in `lab-back/docs/`.** Canonical source.
- Supabase project provisioned (staging + production).
- RLS policies stubbed (read-allow, write-deny by default).
- Auth flow wired in `lab-front` (login, password reset, magic link).
- Sentry + Axiom + PostHog + Better Stack accounts and tokens.
- Fly.io app created for `lab-back`. Vercel project linked to `lab-front`. Both have a green first deploy.
- CI pipeline in each repo (lint, typecheck, test, build) passing on push to `main`.
- NBU catalog parser as a stand-alone script in `lab-back/scripts/` (run once, output JSON).

### Acceptance
- All three repos clone, `pnpm install`, `pnpm typecheck`, `pnpm lint`, and (where applicable) `pnpm test` and `pnpm build` pass.
- `lab-back` boots on `localhost:4000`; `GET /healthz` returns `{ok: true}`.
- `lab-front` boots on `localhost:3000` and renders the empty dashboard.
- A logged-in user can call `patients.search` from `lab-front` and the back returns an empty list without crashing.

---

## Phase 1 — Demo Slice (Weeks 2–3)

**Goal:** the client sees a working demo end-to-end on a single happy path.

### Deliverables
- Patient create + search.
- Order creation form with NBU grid (basic — no virtualization yet).
- Pricing engine with: insurer UB lookup, particular vs OS, single Acto Bioquímico, urgency.
- Result entry (one practice = one input field, with reference range hint).
- PDF generation for "Informe" template matching the sample provided.
- Sign + emit + lock flow.
- Seeded data: 50 NBU practices, IAPOS + Particular, 3 sample patients, 2 demo orders.
- Demo script: a 5-minute walk-through the client can run themselves.

### Out of scope
- Authorization workflows.
- Payments.
- Admin pages.
- Dashboard.

### Acceptance
- Demo flow runs without error in staging.
- PDF visually matches the sample with the lab's confirmed identity.
- Client signs off on the visual + pricing math.

---

## Phase 2 — MVP (Weeks 4–6)

**Goal:** the lab can operate the system in production.

### Deliverables
- Full NBU catalog imported (all ~2000 practices).
- All practice categories searchable in the grid (with virtualization).
- Authorization workflow per practice (status, code, mark-as-authorized).
- Multiple practices per order with totals (particular, insurer, copay).
- Special acts: 660001 (always), 661200 (urgency), 662001 (ABC), 662002 / 662003 (admin acts).
- Result entry for compound practices (e.g. Hemograma with 8 sub-results).
- Result flagging (low/high/critical) computed from reference ranges.
- Payment recording.
- Attachments upload (prescription scans, authorization screenshots).
- Order list with filters: status, date range, insurer, patient.
- Order cancellation (admin-only).
- User invitation + role assignment (admin tools).
- UB value management UI (admin).
- Lab config edit (admin).
- All RLS policies enforced and tested.
- Audit log entries for sensitive actions.

### Acceptance
- 20 real orders processed in staging without manual fixes.
- 100% of e2e critical flows green.
- Lighthouse score ≥ 90 on all main routes.
- Backup + restore drill executed successfully.

---

## Phase 3 — Polish (Weeks 7–8)

**Goal:** a system that looks and feels first-class.

### Deliverables
- Dashboard with KPIs and charts.
- Command palette (`⌘K`) with patient/order/action search.
- Keyboard shortcuts across all main flows.
- Empty states and loading skeletons for every interactive view.
- PDF preview in split view while editing results.
- Email PDF to patient on emit (V1.1 feature; gated by `patient.email != null`).
- Reports module: revenue by day/insurer, top practices, pending authorizations.
- CSV export (admin).
- Dark mode (full parity with light).
- Print stylesheets for non-PDF pages.
- Animation pass (Motion) — focus on micro-interactions (toast in, status pill change, modal open).
- Accessibility audit pass with axe-core; fixes for any violations.

### Acceptance
- Client demos the polished version to potential partners.
- Lighthouse ≥ 95 on dashboard and order list.
- Zero accessibility violations on critical routes.

---

## Phase 4 — Productionization (Week 9)

**Goal:** operational readiness for real use.

### Deliverables
- Runbooks: deploy, rollback, backup/restore, incident response, NBU annual update.
- Onboarding doc for new staff (recepción + bioquímico).
- Monitoring dashboards (Sentry + Axiom + Better Stack).
- Alert rules (PDF emit failure rate, login failure spike, slow query alert).
- Documentation review with the client.
- Pre-launch checklist completed.
- DNS / domain / email DKIM verified.
- Production go-live.

### Acceptance
- Client signs off.
- First real order processed in production.
- No sev-1 incidents in first 14 days.

---

## V2 Roadmap

### Phase 5 — AFIP Integration (3–4 weeks)

Trigger: client requests electronic invoicing.

- Integrate with AFIP WSFE (Web Service de Facturación Electrónica).
- Certificates + private key handling.
- Invoice types: A / B / C / M, with logic by client tax category.
- CAE generation and storage.
- PDF invoice template alongside lab report.
- Reconciliation report (orders → invoices).
- Test mode (homologación) + production switchover.

### Phase 6 — LIS / HL7 Integration (4–6 weeks)

Trigger: client adds analyzers and wants automatic result entry.

- Decide on direct serial integration vs middleware (Mirth Connect).
- HL7 v2.x ORM/ORU message parsing.
- Mapping from device fields to `result` rows.
- Conflict resolution UI (when manual entry exists for a result).
- Quality control workflow.

### Phase 7 — Patient Portal (3 weeks)

Trigger: client wants to offload result delivery from manual email.

- New `apps/portal/` Next.js app in the existing monorepo (sibling of `apps/web/`), imports `@lab/db`, `@lab/auth`, `@lab/pdf`, `@lab/validators` directly.
- Separate Supabase Auth flow (email magic link) for patients; new role `paciente` added to RBAC.
- Restricted RLS policies (added to `packages/db`): `paciente` reads only own orders.
- Result download (PDF) and order history.
- Promote shared shadcn primitives into a new `packages/ui` if both apps need them — only when concrete duplication appears.
- Optional WhatsApp Business API integration for notifications.

### Phase 8 — Multi-tenant SaaS (only if a second lab signs up)

Trigger: a different lab wants to use the platform.

- Promote `lab_config` from singleton to a `tenant` table.
- Add `tenant_id` to every multi-tenant table.
- Update RLS policies to filter by tenant.
- Tenant-aware billing, onboarding flow, custom domains.
- This is a major refactor and pricing change — not casual.

### Phase 9 — Mobile (3–5 weeks)

Trigger: owner or recepción want to operate / consult the system from a phone or tablet.

- New `apps/api/` (Hono + tRPC, deployed to Fly.io or Railway) inside the monorepo. Imports `@lab/db`, `@lab/domain`, `@lab/auth`, `@lab/validators` directly — no codegen, no REST contract drift.
- The HTTP API is the surface used by mobile (and by any future external integration). `apps/web/` keeps using Server Actions in V1; consider migrating to call `apps/api/` only if a concrete reason emerges.
- New `apps/mobile/` (Expo / React Native). Reuses `@lab/validators` and `@lab/domain` directly. UI is mobile-native; the `packages/ui` from Phase 7 is web-only.
- Supabase Auth shared across web, portal, and mobile via JWT.
- Scope MVP to read-heavy flows (order lookup, result viewing, PDF download) before write flows (order creation on mobile is hostile UX — postpone).

---

## Risk-Adjusted Schedule

These estimates assume:
- The architect docs are stable (changes mid-build push timelines).
- The client responds to GAPs within 48h.
- The executor is undistracted (one project at a time).
- No surprise compliance requirements.

If any of these break, add 30% to the affected phase.

## Definition of Done (per deliverable)

A deliverable is "done" when:
1. Implementation matches the spec in this folder.
2. Unit + e2e tests cover the new code paths.
3. Lint, typecheck, tests, and Lighthouse pass in CI.
4. PR is reviewed and merged.
5. Preview deploy is verified manually on critical screens.
6. `10-MEMORY.md` is updated with any decision made during implementation.
