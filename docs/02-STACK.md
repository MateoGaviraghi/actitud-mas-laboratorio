# 02 — Stack

> Technology decisions with reasoning + alternatives considered (mini-ADRs).

## Summary Table

| Layer | Choice | Tier |
|---|---|---|
| Framework | Next.js 15 (App Router, RSC, Server Actions) | OSS |
| Language | TypeScript strict | OSS |
| UI lib | shadcn/ui (Radix primitives) + Tailwind CSS v4 | OSS |
| Tables / Grids | TanStack Table v8 + TanStack Virtual | OSS |
| Forms | react-hook-form + Zod | OSS |
| URL state | nuqs | OSS |
| Command palette | cmdk | OSS |
| Animations | Motion (ex Framer Motion v11) | OSS |
| Icons | Lucide + Tabler Icons | OSS |
| Fonts | Inter Variable + JetBrains Mono | OSS |
| Charts | Recharts (Tremor as wrapper) | OSS |
| Toasts | Sonner | OSS |
| Backend (DB) | Supabase Postgres 15 | Free → Pro USD 25/mo |
| ORM | Drizzle ORM + drizzle-kit | OSS |
| Auth | Supabase Auth (email/password + magic link) | Free → Pro |
| Storage | Supabase Storage (private buckets) | Free → Pro |
| Email | Resend + React Email | Free 100/day → USD 20/mo |
| PDF | @react-pdf/renderer (server-side) | OSS |
| Money | decimal.js + Postgres `numeric(12,2)` | OSS |
| Dates | date-fns + Temporal polyfill | OSS |
| Search | Postgres FTS + pg_trgm | OSS |
| Errors | Sentry | Free → Pro |
| Logs | Axiom (or Vercel Logs) | Free → Pro |
| Analytics | PostHog (self-hosted-able) | Free → Pro |
| Feature flags | Vercel Edge Config | Included |
| Quality | Biome (lint + format) | OSS |
| Testing | Vitest (unit) + Playwright (e2e) | OSS |
| Hosting | Vercel | Free → Pro USD 20/mo |
| Repo / CI | GitHub + GitHub Actions | Free |
| Monitoring | Better Stack | Free → Pro |
| Workspace | pnpm workspaces + Turborepo | OSS |

**Monthly infra cost projection year 1:** ~USD 0 (free tiers).
**Monthly infra cost projection year 2:** ~USD 25–50 (Supabase Pro + Vercel Pro if scale demands).

---

## ADRs (Decision Records)

### ADR-001 — Web app over Desktop

**Decision:** Build as web application (Next.js + Supabase), not Electron desktop.

**Why:**
- Client has stable internet at lab (confirmed).
- Web allows access from owner's home for admin tasks.
- Deploy iteration is faster (no installer distribution).
- Future patient portal extends trivially from the same backend.

**Alternatives considered:**
- **Electron + SQLite local**: lower latency, offline-capable, but adds ~3 weeks for installer/auto-update plumbing and forces a single-PC model. Rejected.
- **PWA hybrid**: middle ground but adds offline sync complexity for marginal gain at MVP scale. Rejected for V1; revisit if connectivity issues emerge.

---

### ADR-002 — Next.js 15 over alternatives

**Decision:** Next.js 15 App Router with React Server Components and Server Actions.

**Why:**
- RSC reduces client bundle dramatically for data-heavy admin UIs.
- Server Actions provide type-safe mutations without a separate REST/tRPC layer.
- Vercel deployment is one command; preview branches per PR.
- Largest React ecosystem; component libraries (shadcn, Tremor) target it natively.

**Alternatives considered:**
- **Remix / React Router 7**: solid, smaller community in LATAM. Rejected.
- **SvelteKit**: smaller bundles, but team familiarity and ecosystem favor React. Rejected.
- **Laravel + Filament**: powerful admin scaffolding, but PHP stack is harder to extend to mobile/edge later. Rejected.

---

### ADR-003 — Supabase over Firebase / self-hosted Postgres + Auth.js

**Decision:** Supabase managed Postgres + Auth + Storage.

**Why:**
- Postgres (not Firestore) — relational data with foreign keys, transactions, joins.
- Row Level Security policies live in the database, not application code — safer.
- Auth, Storage, and DB share a single dashboard and SDK.
- Free tier covers Year 1 comfortably; Pro tier is USD 25/mo when needed.
- Backups, point-in-time recovery, and managed upgrades included.

**Alternatives considered:**
- **Firebase**: NoSQL is wrong for this domain (heavy relational data). Rejected.
- **Neon + Auth.js + UploadThing**: more flexible, but ~1 extra week of plumbing for auth/storage/email. Rejected for MVP; viable migration target if Supabase pricing becomes an issue at scale.
- **Self-hosted Postgres on VPS**: cheaper at scale but ops burden incompatible with "salir del paso". Rejected.

**Lock-in mitigation:** Drizzle ORM means database schema is portable. Auth migration would be the painful part but is straightforward (~1 week if ever needed).

---

### ADR-004 — Drizzle over Prisma

**Decision:** Drizzle ORM for schema, queries, and migrations.

**Why:**
- TypeScript-first, no codegen step.
- Generates plain SQL that's readable in pull requests.
- Better performance for the kind of read-heavy listing queries this app does.
- Migrations are SQL files that can be reviewed and edited.

**Alternatives considered:**
- **Prisma**: more popular, better DX for beginners, but slower at runtime and abstracts SQL away. Rejected.
- **Raw `postgres` driver + Zod**: maximum control, but reinvents the wheel for joins and migrations. Rejected.

---

### ADR-005 — shadcn/ui over Mantine / MUI / Chakra

**Decision:** shadcn/ui as the component foundation, Tailwind v4 for styling.

**Why:**
- Components are copied into the repo — full ownership, no version-bump breakage.
- Built on Radix primitives, so accessibility (focus management, ARIA, keyboard nav) is correct out of the box.
- Tailwind v4 brings native CSS, no PostCSS plugin pipeline, faster builds.
- Easy to theme with a design token CSS layer (see `06-UI-UX.md`).

**Alternatives considered:**
- **Mantine**: rich and batteries-included, but you ship the whole library and visual is harder to customize without overriding deeply. Rejected.
- **MUI**: huge, slow, Material aesthetic doesn't fit a clinical/IDE-dense UI. Rejected.
- **Chakra v3**: smaller ecosystem now, less momentum. Rejected.

---

### ADR-006 — @react-pdf/renderer over Puppeteer/Playwright HTML→PDF

**Decision:** Generate PDFs declaratively in React (server-side) using @react-pdf/renderer.

**Why:**
- Deterministic layout — no surprise reflows.
- No headless browser binary (smaller deploy bundle, faster cold starts on Vercel).
- Same React mental model as the rest of the app.
- Component-based templates are easy to version (header v1, v2, etc.).

**Alternatives considered:**
- **Puppeteer / Playwright → PDF**: renders any HTML, but cold-start latency on serverless is brutal (1–3s). Rejected for MVP.
- **pdfmake / jsPDF**: imperative APIs, harder to keep templates pixel-perfect over time. Rejected.
- **External service (PDFMonkey, DocSpring)**: per-PDF cost adds up. Rejected.

---

### ADR-007 — Money handling

**Decision:** All monetary values stored as Postgres `numeric(12,2)`, manipulated in code via `decimal.js`, transported over the wire as strings.

**Why:**
- JavaScript `number` is IEEE-754 float — loses precision on amounts like `1650.10`.
- Decimal type is a discrete, well-understood domain that audits cleanly.
- String-on-wire avoids float coercion at JSON boundaries.

**Hard rule:** No file in this codebase may add, subtract, multiply, or divide currency amounts as a plain JS `number`. Reviewers reject PRs that do.

---

### ADR-008 — Biome over ESLint+Prettier

**Decision:** Biome as the single tool for linting and formatting.

**Why:**
- ~10x faster than ESLint on this codebase size.
- Single config, single command.
- Good Next.js + TypeScript defaults.

**Alternatives considered:**
- **ESLint + Prettier**: industry standard but slower and split-config. Rejected.
- **Oxlint**: faster than Biome on some benchmarks but younger and less Next-aware. Reconsider in 6 months.

---

### ADR-009 — Resend over SES / Sendgrid / Postmark

**Decision:** Resend for transactional email.

**Why:**
- React Email integration is first-class (template lives next to component code).
- Free tier covers MVP usage.
- Reasonable LATAM deliverability.

**Alternatives considered:**
- **SES**: cheaper at scale, much harder to integrate and monitor.
- **Postmark**: best deliverability, but more expensive at low volume.
- **Sendgrid**: legacy choice, complex dashboard.

---

### ADR-010 — Auth in Supabase, RBAC in `app_metadata`

**Decision:** Use Supabase Auth for identity. Roles (`admin`, `recepcion`, `bioquimico`) stored in `auth.users.app_metadata.role`. Server Actions and RLS policies both read from JWT claims.

**Why:**
- One source of truth for identity.
- `app_metadata` cannot be modified by the user — safe for authorization.
- RLS policies can reference the role from the JWT directly.

**Alternatives considered:**
- **Custom roles table joined on every query**: more flexible (role per resource) but overkill for V1.
- **Auth.js**: more flexible providers, but means running our own user table and integrating storage separately.

---

### ADR-011 — Monorepo (pnpm workspaces + Turborepo)

**Decision:** Single repo organized as a pnpm workspace, orchestrated by Turborepo. Code is split into `apps/*` (deployable surfaces) and `packages/*` (shared libraries). Package alias prefix is `@lab/*`.

**Why:**
- Patient portal (Phase 7) and mobile (post-V1) need to share `domain`, `db`, `auth`, `validators`, and `pdf` logic with the admin web app. Multi-repo would force npm publishing or git submodules; monorepo lets them be imported as TypeScript source directly.
- Domain logic, schema, and validators live in `packages/`, so a future `apps/api/` (HTTP layer for mobile) or `apps/hl7-listener/` (Phase 6) is a folder add, not a refactor.
- Single CI pipeline, single PR review, single dependency graph. Cross-cutting changes (schema → server action → UI) ship in one atomic commit.
- Turborepo caches `build`, `lint`, `typecheck`, `test` per package — incremental CI as the repo grows.
- The day a real split between repos is justified (e.g. open-sourcing a package, separate team ownership), each `packages/*` is already a self-contained unit and can be lifted out.

**Layout:**

```
apps/
  web/                  ← Next.js admin (Phase 0-4)
  portal/               ← Patient portal (Phase 7)
  api/                  ← HTTP API for mobile/external (post-V1, when needed)
  afip-worker/          ← AFIP WSFE worker (Phase 5)
  hl7-listener/         ← HL7 ingestion (Phase 6)
packages/
  domain/               ← Pricing, money, status FSM, ref ranges — pure TS
  db/                   ← Drizzle schema + migrations + typed queries
  auth/                 ← Supabase Auth helpers + zact() wrapper
  pdf/                  ← @react-pdf templates (informe, presupuesto)
  validators/           ← Zod schemas (cross-surface)
  config/               ← env, feature flags, constants
  ui/                   ← shadcn primitives shared across apps (added in Phase 7)
tooling/
  biome/                ← shared Biome config
  tsconfig/             ← base tsconfigs
  ci/                   ← reusable GitHub Actions workflows
docs/                   ← spec files (00-OVERVIEW … 11-ROADMAP)
```

Apps in Phase 0 = `apps/web/` only. The rest are created as their phase ticks in.

**Alternatives considered:**
- **Single Next.js repo, all code in `app/` and `lib/`** (original spec): simplest, works perfectly for one surface. Rejected because patient portal + mobile are committed in the 6–12 month horizon, and sharing code across them via copy-paste or npm publishing would cost more than the workspace setup.
- **Two repos (`lab-front` + `lab-back` + `lab-shared` npm package):** justifies itself only when there are independent teams or wildly different deploy cadences. At one team, one client, one product, it's pure overhead: doubled CI, REST/tRPC plumbing between Next.js and the API, latency cost on every request, schema duplication across publish steps. Rejected.
- **Nx instead of Turborepo:** more features, steeper learning curve, opinionated generators we don't need. Turborepo's caching and task graph are enough.
- **Bun workspaces:** faster, but Next.js + Drizzle + Vercel toolchain assumes pnpm/npm. Reconsider in 12 months.

**Rules that follow from this decision (enforced in `09-RULES.md`):**
- `packages/*` may never import from `apps/*`. Dependencies point one way: apps depend on packages.
- `packages/*` cannot import from each other in a cycle. Allowed direction: `db → domain`, `auth → db`, `pdf → domain + db`, `validators` stands alone.
- All cross-package imports use the `@lab/*` alias, never relative paths across packages.
- A package is allowed to depend on third-party libraries only if every app that imports it can tolerate the bundle cost.
