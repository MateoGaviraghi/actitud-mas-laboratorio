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
| Hosting (front) | Vercel | Free → Pro USD 20/mo |
| Hosting (back) | Fly.io (gru region, AR-friendly) | Free → ~USD 5/mo |
| Repo / CI | GitHub + GitHub Actions | Free |
| Monitoring | Better Stack | Free → Pro |
| Transport | Hono + tRPC | OSS |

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

### ADR-011 — Three repositories: lab-back, lab-front, lab-shared

**Decision:** Split the project across three Git repositories at the same level on disk. `lab-back` (Hono + tRPC + Drizzle), `lab-front` (Next.js 15 admin UI), `lab-shared` (Zod schemas + TS types + constants). Both app repos consume `lab-shared` via a `file:../lab-shared` dependency during local dev. In CI, `lab-shared` is checked out into a sibling path; eventually we migrate to GitHub Packages.

**Why:**
- Owner explicitly requested separation of frontend and backend repos, with mobile (Phase 9) and patient portal (Phase 7) on the 6–12 month horizon.
- Backend will host the HTTP layer that mobile and the portal consume — having it as a standalone service from day one removes a future migration.
- `lab-shared` is the single source of truth for Zod schemas — same validation runs on both ends, no drift.

**Layout on disk:**

```
Desktop/
├── lab-back/
│   ├── src/
│   │   ├── main.ts                 Hono entrypoint
│   │   ├── trpc/                   tRPC server + context + protected procedures
│   │   ├── routers/                tRPC procedures grouped by domain
│   │   ├── db/                     Drizzle schema, queries, admin client
│   │   ├── domain/                 Pricing, money, status FSM, ref ranges
│   │   ├── pdf/                    @react-pdf templates
│   │   ├── auth/                   JWT verification, role policies
│   │   └── config/                 env, feature flags
│   ├── drizzle/migrations/
│   ├── docs/                       The canonical project spec.
│   ├── Dockerfile, fly.toml
│   └── package.json
│
├── lab-front/
│   ├── app/                        Next.js App Router
│   ├── components/                 shadcn primitives + domain components
│   ├── lib/                        tRPC client, Supabase browser client, utils
│   ├── next.config.ts
│   └── package.json
│
└── lab-shared/
    ├── src/
    │   ├── validators/             Zod schemas (single source of truth)
    │   ├── types/                  TS types derived from schemas, plus envelopes
    │   └── constants/              LOCALE, TIMEZONE, NBU special codes, TTLs
    └── package.json
```

**Cross-repo type contract:**

- **Runtime / wire:** `lab-front` calls `lab-back` over HTTPS at `${NEXT_PUBLIC_API_URL}/trpc`. Auth via `Authorization: Bearer <Supabase JWT>`.
- **Validation:** `lab-shared` exports all input/output Zod schemas. Both repos import them. The schema is the contract.
- **tRPC types:** `AppRouter` type lives in `lab-back/src/routers/index.ts`. In Phase 0 the front uses a permissive `AnyRouter` stub so the client compiles. **Phase 1 introduces a proper type pipeline** — either a generated `.d.ts` artifact published from `lab-back`, or a `file:` dev dependency. Tracked in `10-MEMORY.md`.

**Alternatives considered:**
- **Monolithic Next.js (Server Actions + RSC, all in one repo):** simplest, originally proposed. Rejected by owner because of the explicit ask to separate front and back as the project transitions from "backup" to real product.
- **Monorepo (pnpm workspaces + Turborepo):** briefly attempted on 2026-05-13 and reverted same day. Gives internal separation without two physical repos but the owner specifically wanted independent repos. See `10-MEMORY.md`.
- **Two repos (back + front, no shared):** forces duplicating Zod schemas. Schema drift is a guaranteed bug class. Rejected.

**Rules that follow:**
- Zod schemas live in `lab-shared/src/validators/` — never duplicated in back or front.
- `lab-back` exposes business logic only through tRPC procedures (plus `/healthz` and webhook routes).
- `lab-front` never embeds SQL, Drizzle queries, or `Decimal` math — those live in `lab-back`.
- The three repos sit side by side on disk; `file:../lab-shared` resolves locally.

---

### ADR-012 — Hono + tRPC for the backend transport

**Decision:** `lab-back` is a Hono HTTP server. All business endpoints are tRPC procedures mounted under `/trpc`. Non-tRPC HTTP routes are reserved for `/healthz`, `/webhooks/*`, and the PDF stream route.

**Why:**
- Hono is lightweight, fast, edge-friendly, and has a first-class tRPC adapter (`@hono/trpc-server`). Faster cold starts than Express; less ceremony than NestJS.
- tRPC keeps end-to-end typesafety between `lab-back` and `lab-front` without OpenAPI codegen.
- Procedures are organized by domain (`patients`, `orders`, `practices`, `reports`) — the same shape the old Server Action namespacing had.
- Mobile (Phase 9) consumes the same tRPC server from React Native, or falls back to plain HTTP if a non-TS client appears.

**Alternatives considered:**
- **NestJS:** richer DI, decorators, ecosystem. Too much ceremony for one dev.
- **Express:** old, slow, no built-in tRPC adapter, weaker TS support.
- **Fastify:** fast, but tRPC adapter is more mature on Hono.
- **REST instead of tRPC:** more universal but throws away the typesafety that was a core reason to keep both ends in TypeScript.

**Rules that follow:**
- `protectedProcedure` is the default for any non-public endpoint.
- `requireAction('action.name')` checks role policy. The policy matrix is in `lab-back/src/auth/policies.ts`.
- Procedures must validate input with a schema imported from `@lab/shared/validators`. Never define an inline schema in a router.
