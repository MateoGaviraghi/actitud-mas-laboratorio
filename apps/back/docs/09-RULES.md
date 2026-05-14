# 09 — Rules

> Conventions, do's and don'ts for executors (humans or AI agents).

## Language

- **Code & file names**: English.
- **UI copy & user-facing strings**: Spanish (rioplatense).
- **Error messages in Server Actions**: Spanish.
- **Comments**: only when they explain *why*, never *what*. Default to no comments.
- **Docs in this folder**: English.

## Naming Conventions

| Element | Convention | Example |
|---|---|---|
| Folders | kebab-case | `obras-sociales/` |
| Files (TS/TSX) | kebab-case | `nbu-grid.tsx`, `pricing-engine.ts` |
| React components | PascalCase | `NBUGrid`, `MoneyDisplay` |
| Hooks | camelCase, `use` prefix | `useOrderDraft`, `usePatientSearch` |
| Server Actions | camelCase, dotted namespace | `orders.createDraft`, `results.upsert` |
| DB tables | snake_case singular | `order`, `order_practice`, `ub_value` |
| DB columns | snake_case | `created_at`, `protocol_number` |
| Enums (DB) | snake_case lowercase | `'autorizada'`, `'borrador'` |
| Zod schemas | camelCase, `Schema` suffix | `orderCreateSchema` |
| TS types | PascalCase | `Order`, `PatientRow`, `ActionResult<T>` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_UPLOAD_SIZE_BYTES` |

## TypeScript

- `strict: true` plus `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `exactOptionalPropertyTypes: true`.
- No `any`. If you genuinely need it, use `unknown` and narrow with Zod.
- Prefer type aliases over interfaces, except when extending DOM types.
- Inferred return types are fine in app code; explicit at library boundaries.
- Always import types separately: `import type { Order } from '...'`.

## React

- Server Components are the default. Convert to client component only when:
  - You need state, refs, effects, or browser APIs.
  - You consume a context.
  - You use a third-party client-only lib.
- Keep client components small; pass data in via props.
- Use Suspense boundaries around RSC data fetches.
- One component per file; co-locate small subcomponents only when they're truly local.

## Forms

- All forms use `react-hook-form` with the **Zod resolver**.
- The same Zod schema validates client-side and server-side. Never duplicate.
- On submit, call the Server Action and pipe errors to `setError`.
- Disable submit while pending; show a loading state.
- Optimistic UI for reversible mutations (add line, remove line); pessimistic for irreversible (emit PDF).

## Money

> **NEVER** add, subtract, multiply, or divide money as a plain JS `number`.

- Store in DB as `numeric(12, 2)`.
- Manipulate in code with `decimal.js`.
- Pass over the wire as a string.
- Format for display with `Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })`.
- All `<MoneyDisplay>` and `<MoneyInput>` are the single source of truth for currency UX.

## Dates

- Store as `timestamptz`.
- Manipulate with `date-fns` (timezone-aware) — never raw `Date` arithmetic.
- Display with the locale `es-AR` and timezone `America/Argentina/Cordoba`.
- ISO 8601 strings over the wire.

## Server Actions

- Use the `zact()` helper. It enforces:
  - Input validation via Zod.
  - Authorization via role check.
  - Error envelope return shape.
  - Sentry breadcrumb on failure.
- Never throw raw errors back to the client; map to `AppError`.
- Always return a typed shape; clients shouldn't infer from runtime.

## Database

- Schema changes go through `drizzle-kit generate`. Migration files are reviewed in their own PRs.
- Never run raw `DROP` / destructive SQL without an expand-then-contract migration.
- Indexes for every FK and every column used in WHERE / ORDER BY at scale.
- Avoid SELECT *. Project only what you need.
- Use transactions for multi-table writes (Drizzle: `db.transaction(...)`).
- Reads at default isolation; order finalization at `SERIALIZABLE` if it ever needs cross-row consistency.

## Monorepo Structure

The repo is a pnpm workspace. Read `03-ARCHITECTURE.md` for the full layout. The rules below are non-negotiable.

- **Where code lives:**
  - `packages/domain` — pricing, money, status FSM, ref ranges, validation. Pure TypeScript, no I/O, no React.
  - `packages/db` — Drizzle schema, migrations, typed queries. Imports `domain` for value types.
  - `packages/auth` — Supabase helpers, `zact()` wrapper, role policies.
  - `packages/pdf` — `@react-pdf` templates and bundled fonts.
  - `packages/validators` — Zod schemas shared across apps. Stands alone (no deps on other packages).
  - `packages/config` — env parsing, feature flags, constants.
  - `apps/web` — Next.js admin: routes, components, server-action entrypoints. Composition only; business logic stays in packages.

- **Dependency direction is one-way.** Apps depend on packages. Packages never import from apps. CI enforces this with `eslint-plugin-boundaries` (or equivalent).

- **No package cycles.** Allowed graph: `validators` and `config` stand alone → `domain` → `db` → `auth` → `pdf`. If two packages need each other, merge them.

- **No barrel-file re-exports across packages.** Each package exports from its `src/index.ts`; consumers import named symbols. Internal files within a package can use relative imports; cross-package imports always use `@lab/*`.

- **Server Actions are thin entrypoints.** `apps/web/server-actions/*.ts` only do: parse input via `@lab/validators`, call `@lab/auth.zact()`, dispatch to `@lab/domain` + `@lab/db`, return the typed envelope. No business logic, no SQL, no decimal math inline.

## Imports & Modules

- **Within an app:** absolute imports via `@/` alias (e.g. `@/components/domain/nbu-grid`).
- **Across packages:** workspace alias `@lab/*` (e.g. `@lab/domain/pricing`, `@lab/db/queries/orders`). Never relative paths that cross a package boundary.
- Group order: external · empty line · `@lab/*` workspace packages · empty line · `@/` internal · empty line · relative.
- Side-effect imports last (`import './setup'`).
- Never re-export from barrel files (`index.ts`) within an app — bad for tree shaking and slow IDE. Each `packages/*` exposes a single `src/index.ts` for its public surface; consumers import named symbols from sub-paths when granularity matters.

## Component API Conventions

- Props are an inline type literal, not `interface`, named `Props` locally.
- Boolean props are positive: `disabled`, not `notDisabled`.
- Event props use `on*` prefix: `onSelect`, `onChange`, `onConfirm`.
- Render props use `render*` or `children`-as-function — choose one per component.
- Optional callbacks default to `undefined` — never `() => {}`.

## Tailwind

- Use design tokens, not raw color values: `bg-primary`, not `bg-blue-600` (unless inside the tokens file).
- Tailwind classnames sorted by Biome plugin (no manual ordering).
- Use `cn()` utility for conditional class composition.
- No custom CSS files except `globals.css` (for tokens + `@layer base`).
- Use `data-*` attributes for variant states; style with `data-[state=open]:bg-...`.

## Accessibility

- Every actionable element either has visible text or `aria-label`.
- Focus states never removed.
- Color contrast checked in CI via Playwright + axe-core on key screens.
- Use Radix primitives for any disclosure UI (Dialog, Popover, Tabs) — they handle focus correctly.

## Testing

- **Unit tests required** for:
  - Domain layer (pricing engine, money math, reference value rules).
  - Server Action handlers (validation + authorization).
- **e2e tests required** for:
  - Login + role-based access.
  - Order creation flow.
  - Result entry flow.
  - PDF emission flow.
- Tests run on every PR; CI blocks merge on failure.
- Avoid testing implementation details. Test behavior.

## Commits

- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`).
- Subject under 72 chars, imperative mood.
- Body explains *why* when the diff isn't self-evident.
- One topic per commit; one feature per PR.

## Pull Requests

- Title = commit subject.
- Description sections: **Why** · **What changed** · **How to test** · **Screenshots (if UI)**.
- Self-review the diff before requesting review.
- Tag `db-migration` label if schema changes; trigger separate review track.

## Branching

- `main` is always deployable.
- Feature branches: `feat/order-grid-virtualization`.
- Fix branches: `fix/pricing-rounding-half-up`.
- No long-lived release branches in V1.

## Logging

- Structured: `log.info({ event: 'order.emit', orderId, durationMs })`.
- Never log payloads with PII / PHI.
- Choose level deliberately: `error` for actionable problems, `warn` for degraded paths, `info` for business events, `debug` for development-only.
- Errors that surface to users go through Sentry; routine `info` and `warn` go to Axiom.

## File Size Limits

- Components: aim for under 200 lines. Beyond 300, split.
- Server Actions: under 100 lines per handler. Push logic into the domain layer.
- Modules: under 400 lines.

## Don't

- ❌ Don't add an ORM/BaaS/library because it's trendy.
- ❌ Don't introduce abstractions for one caller — wait for the third.
- ❌ Don't use `useEffect` for data fetching in client components — use Server Components or `useQuery`.
- ❌ Don't store enum values as strings in the app and rely on convention — use Postgres enums + Zod literals.
- ❌ Don't log a complete `request` or `user` object. Log specific fields by name.
- ❌ Don't trust any client input. Re-validate on the server.
- ❌ Don't disable lint or type errors with `// @ts-ignore` or `// biome-ignore` without a tracked TODO.
- ❌ Don't merge a PR with red CI.
- ❌ Don't ship anything that touches money or PHI without a unit test.
- ❌ Don't put domain logic, SQL, or decimal math inside `apps/web/server-actions/*` — push it into `@lab/domain` or `@lab/db`.
- ❌ Don't import from `apps/*` inside `packages/*`. Dependency direction is one-way.
- ❌ Don't use a relative path that crosses a package boundary. Use `@lab/*`.

## Do

- ✅ Default to RSC. Promote to client only when necessary.
- ✅ Read `04-DATA-MODEL.md` before touching the schema.
- ✅ Read `08-SECURITY.md` before touching auth/RLS.
- ✅ Write the test before the fix when reproducing a bug.
- ✅ Update `10-MEMORY.md` when you make a decision worth remembering.
- ✅ Ask before introducing a new top-level dependency.
- ✅ Prefer deletion to addition.
