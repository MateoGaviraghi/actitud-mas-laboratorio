# 10 — Memory

> Decisions log, conflicts, gotchas, "why we did X". This file grows over the life of the project.

## Open Gaps (need client answer to close)

### GAP-01 — Legal titularity of the new lab
**Status:** open
**Question:** Is the new lab registered under Bioq. Dina Bulacio, Bioq. Gonzalo Alvarez, or a joint legal entity?
**Why it blocks design:** The PDF report header, footer, signature line, and `lab_config.legal_name / cuit / signing_professional_*` fields are all derived from this answer.
**Current hypothesis:** Both (joint), per client verbal answer. Default to Dina as signing professional until confirmed.
**Action needed:** Client to provide:
- Legal name as registered
- CUIT
- Address
- Phone
- Signing professional's full name + matrícula + signature image (PNG, high-res)
- Whether ownership is single or joint (and if joint, who signs by default)

---

### GAP-02 — UB values per insurer
**Status:** open
**Question:** What is the current value of the Unidad Bioquímica for each insurer the lab works with?
**Why it blocks operation:** Without these values, the pricing engine returns zeros. The system can ship without values pre-loaded if the admin updates them in onboarding, but it must be done before the first real order.
**Action needed:** Client to provide a sheet with: insurer name · code · current UB value · effective date.

Minimum to ship: Particular + IAPOS values.

---

### GAP-03 — Insurer copay rules
**Status:** open
**Question:** Which insurers charge the patient a copay (porcentaje a cargo del paciente), and how is it computed?
**Why it blocks design:** Pricing engine needs a copay rule per insurer. Default in V1 is `0` (insurer pays full amount); we can adjust later.
**Action needed:** Client confirms the rule for each insurer.

---

### GAP-04 — Referring doctors directory
**Status:** open
**Question:** Does the client want a stored directory of referring doctors (recurring across orders), or is free-text per order acceptable for V1?
**Why it blocks design:** Affects `04-DATA-MODEL.md`. Current decision: free-text V1, table in V2.
**Action needed:** Client confirms free-text is acceptable.

---

### GAP-05 — Practice catalog scope
**Status:** open
**Question:** Does the lab actually run all 2,000 NBU practices, or a working subset?
**Why it blocks design:** Full catalog is parsed and loaded regardless. But the *typeahead default sort* should prioritize practices actually used at this lab. We can ship with no preference and learn from usage.
**Action needed:** Client (optional) provides a list of the top 50 practices they run. Otherwise we deduce from order usage after 30 days.

---

### GAP-06 — Email delivery preference
**Status:** open
**Question:** Should signed PDFs be emailed to patients automatically, on demand, or never (V1)?
**Why it blocks design:** Decision affects V1.1 vs V2 scope of the email feature.
**Action needed:** Client confirms.

---

## Conflicts

### CONFLICT-01 — Lab identity in source materials

The intake documents reference two different identities:
- **Bioq. Gonzalo Omar Alvarez** (M.P. Nº 52|2 F4), "Actitud+ Laboratorio" — appears in the sample PDF report and the existing software screenshot.
- **Bioq. Dina Bulacio** — appears on the physical pre-printed prescription form (the new lab's intake form).

Working hypothesis: the new lab operates under Dina Bulacio's name and matrícula, while Gonzalo retains "Actitud+" separately and is sourcing the software for both. To be confirmed via GAP-01.

---

## Decisions Log

### 2026-05-11 — Web application, not desktop
Cliente confirmó internet estable en el local. Next.js + Supabase chosen over Electron. See ADR-001.

### 2026-05-11 — Single tenant in V1; multi-tenant primitives present
Schema includes `lab_id` semantics implicitly (singleton `lab_config`). Adding a `tenants` table later is a migration, not a rewrite.

### 2026-05-11 — No AFIP in V1
Cliente factura aparte. Roadmap reserves a V2 phase for AFIP integration if requested.

### 2026-05-11 — No HL7 / LIS integration in V1
Manual result entry only. Roadmap reserves a V2 phase for autoanalyzer connectivity.

### 2026-05-11 — Catalog completo parseado de los PDFs del NBU
3 source PDFs (anexo 2023, 2024, NBU-2012-act-2016). One-shot parser writes JSON; `practices.import` loads it. Manual edits stay editable after import.

### 2026-05-11 — Snapshot fields on `order_practice`
Codes, names, units, and UB values are duplicated onto the line item at order time. Reason: historical orders must remain reproducible after the NBU catalog updates.

### 2026-05-11 — Append-only audit_log
No updates, no deletes. RLS allows admins to read all, non-admins to read only their own actions.

### 2026-05-11 — Money handling stack
`numeric(12,2)` in DB · `decimal.js` in code · string on wire · `Intl.NumberFormat('es-AR')` on display. No JS `number` arithmetic on currency.

### 2026-05-11 — Postgres enums over lookup tables
For fixed, small, slow-changing sets (role, order status, payment method). Migrating an enum is a known operation; the readability win is worth it.

### 2026-05-11 — Drizzle over Prisma
Performance + SQL transparency + smaller runtime. See ADR-004.

### 2026-05-11 — Biome over ESLint + Prettier
Speed. See ADR-008.

### 2026-05-11 — @react-pdf/renderer over Puppeteer
Avoids the headless browser cold-start penalty on Vercel. See ADR-006.

### 2026-05-13 — Reverted: monorepo attempted, then split into 3 repos at owner's request
Owner originally asked to split into `lab-front` + `lab-back`. I recommended a monorepo as an intermediate option (one repo with `apps/*` + `packages/*`). Owner picked the monorepo from a menu after my recommendation pushed in that direction. After bootstrap completed (one commit, no remote) the owner clarified they really wanted the physical split — my framing had nudged the decision instead of presenting symmetric options. Reverted same day.

Final architecture: **three repos**, sitting side by side on disk:
- `lab-back/` — Hono + tRPC + Drizzle (this repo). Hosts the canonical `docs/` spec.
- `lab-front/` — Next.js 15 admin UI.
- `lab-shared/` — Zod schemas + TS types + constants. Imported by both via `file:../lab-shared`.

The monorepo attempt is preserved in branch `monorepo-attempt-backup` for reference. Documented in ADR-011 + ADR-012 ([`02-STACK.md`](./02-STACK.md)). Layout in [`03-ARCHITECTURE.md`](./03-ARCHITECTURE.md). Phase 0 deliverables rewritten in [`11-ROADMAP.md`](./11-ROADMAP.md).

**Lesson on architect framing:** when an owner asks for X and I think Y is better, the right move is to present X and Y as symmetric options with their tradeoffs, not to lead with my preference. The menu I tendered was effectively "do what I want (monorepo) / do what you asked (split repos, with extra cost framing) / let me explain". That biases the choice. Going forward: present alternatives as peers, then offer my recommendation explicitly *after* the user has seen the tradeoffs.

### 2026-05-13 — Cross-repo type pipeline deferred to Phase 1
`AppRouter` type lives in `lab-back/src/routers/index.ts`. In Phase 0 the front uses a permissive `AnyRouter` stub so the tRPC client compiles. End-to-end typesafety on procedure inputs/outputs is preserved via the shared Zod schemas in `@lab/shared/validators` — the schema is the contract. The fully-typed pipeline (one of: `file:../lab-back` dev dep, generated `.d.ts` artifact, GitHub Packages publish) lands in Phase 1 once the API surface stabilizes.

---

## Gotchas

### Argentine inflation makes the UB value a moving target
The admin needs a clear, low-friction way to update UB values per insurer. The schema models this as time-ranged values (`valid_from`, `valid_to`) so historical orders are pinned to the rate at their date. Don't drift to "current value = single row" later — you'll lose historical accuracy.

### Sequence-based protocol numbers and concurrency
Even though concurrency is low, never compute `MAX(protocol_number) + 1` in app code. Always use the Postgres sequence. Multiple terminals creating orders at the same time would otherwise collide.

### Never import `@trpc/server` in the front bundle
@trpc/server throws on module evaluation in non-server environments. If
`lab-front` imports it (even with `import type` of `initTRPC` followed by
ReturnType inference where TS pulls value-side info), the resulting bundle
crashes during React hydration and the browser shows a generic
"page couldn't load" with no actionable console error. Use
`createTRPCClient` from `@trpc/client` instead. The real `AppRouter` type
must arrive via a type pipeline (`.d.ts` artifact published from lab-back,
or a `file:../lab-back` dev dep — both options are tracked above), not by
constructing a stub on the front.

### `@react-pdf/renderer` and fonts
Custom fonts (Inter, JBM) need to be registered explicitly via `Font.register`. Use locally bundled font files, not Google Fonts URLs — those fail in Vercel's serverless function cold paths.

### Supabase RLS and `service_role` key
The `service_role` key bypasses RLS. Treat it like `root`. It must NEVER reach the browser. Lint rule (`no-restricted-imports`) blocks importing it from anywhere other than `lib/db/admin.ts`.

### Argentine timezone has historical complications
`America/Argentina/Cordoba` is the right zone for Santa Fe. Don't use `America/Buenos_Aires` and don't use a fixed `-03:00` offset — provinces have differed in the past.

### DNI uniqueness
A patient's DNI is unique per country, but old patients sometimes lack DNI (foreigners with passport, infants). Schema enforces UNIQUE on DNI only `WHERE deleted_at IS NULL`, allowing soft-deleted duplicates without violating constraint.

### Decimal handling at the database driver
`postgres` driver returns `numeric` as a string by default. We coerce to `Decimal` inside the Drizzle custom column type — don't let JS auto-parse it to a number anywhere along the way.

### Status transitions are not arbitrary
Order status transitions: `borrador → confirmada → en_proceso → resultados_cargados → emitida → entregada`. Plus terminal `anulada`. Enforce in a domain helper (`canTransition(from, to)`), called from every status-changing Server Action. Don't let the UI choose freely.

### Don't trust the client for totals
The order grid shows totals as computed client-side for instant feedback. **Server recomputes totals on save**. Persisted totals are always server-trusted.

### Reference ranges depend on patient sex and age
The `practice.reference_value_template` JSONB stores ranges; the result entry screen evaluates them for the actual patient. Don't hardcode ranges in the PDF template — they must match what was evaluated.

### `lab_config.signing_signature_path` is sensitive
The image of the bioquímico's actual stamp/signature is in private storage. Never serve it via a public URL. Read it server-side and embed in the PDF.

---

## Things We Considered and Rejected

- **Realtime sync of order changes between terminals.** With 1–2 concurrent users, the complexity is not worth it. Revisit if usage grows.
- **Versioned NBU catalog (each year as a frozen snapshot).** Decided against: the snapshot fields on `order_practice` already preserve historical accuracy. A separate "version" entity would be over-engineering.
- **Multi-currency.** Argentine pesos only. If lab opens a USD pricing tier later, add at that point.
- **Soft delete on `result`.** Results are append-and-correct; we keep history in an audit_log entry and overwrite the row. Simpler.
- **A separate `address` table.** Patient and lab addresses are flat columns; we don't have a geocoding requirement.
- **A queue for PDF generation.** PDFs are small (< 50KB) and fast (< 2s). Inline procedure call is fine. Add a queue only when batch operations emerge in V2.
- **Monorepo (pnpm workspaces + Turborepo).** Attempted 2026-05-13, reverted same day. Final shape is three repos. See the decisions log.
- **Server Actions / RSC architecture in `lab-front`.** Dropped when the project split. The front is a Next.js client that calls `lab-back` via tRPC; data fetching uses TanStack Query, not Server Components with direct DB access.

---

## Lessons (to be filled as implementation proceeds)

> _Add post-implementation observations here: things that surprised the team, fixes that mattered, perf wins, etc._
