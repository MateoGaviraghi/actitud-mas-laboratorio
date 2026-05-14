# lab-back

Clinical laboratory management system — **backend** (API server). Companion repos:

- [`lab-front`](../lab-front) — Next.js admin UI
- [`lab-shared`](../lab-shared) — Zod schemas, TS types, constants

> The full project spec lives in [`docs/`](./docs). Start with [`CLAUDE.md`](./CLAUDE.md).
>
> **¿Sos un dev nuevo en el proyecto?** Leé primero [`docs/12-COLLABORATING.md`](./docs/12-COLLABORATING.md) — tiene el onboarding completo (setup local, env vars, workflow de git, casos típicos).

## Stack

Hono (HTTP) · tRPC (RPC) · Drizzle ORM · Supabase (Postgres + Auth + Storage) · @react-pdf/renderer · decimal.js · Biome · Vitest.

See [`docs/02-STACK.md`](./docs/02-STACK.md) for full rationale and ADRs.

## Prerequisites

- Node ≥ 20.11.0
- pnpm ≥ 9.0.0 (`corepack enable`)
- **`NPM_TOKEN` env var** with `read:packages` scope (ver "REGLA ESTRICTA" abajo)

> **Ya no hace falta clonar `lab-shared`.** Se baja del registry de GitHub Packages.

## Commands

```bash
export NPM_TOKEN=ghp_xxxxx   # token de GitHub con scope read:packages
pnpm install                 # baja @lab/shared del registry privado
pnpm dev                     # tsx watch src/main.ts → http://localhost:4000
pnpm build                   # tsc → dist/
pnpm start                   # node dist/main.js
pnpm typecheck
pnpm lint
pnpm test                    # vitest
pnpm db:generate             # drizzle-kit generate
pnpm db:push                 # apply schema to local DB
pnpm db:studio               # drizzle studio
```

---

## ⚠️ REGLA ESTRICTA — Cómo trabajar con `@lab/shared`

> Estas reglas son **OBLIGATORIAS**. Si no las seguís, vas a romper `pnpm install`, los deploys o la sincronización de schemas entre back y front.

### Regla 1 — El paquete viene del registry, no del filesystem

`package.json` declara:

```json
"@lab/shared": "npm:@mateogaviraghi/lab-shared@^0.1.0"
```

Eso significa **alias**: el código sigue importando `from '@lab/shared/...'`, pero pnpm resuelve el paquete real desde `@mateogaviraghi/lab-shared` en **GitHub Packages** (`https://npm.pkg.github.com`).

**Nunca vuelvas a `file:../lab-shared`.** Rompe el Dockerfile, rompe Vercel, rompe Railway, rompe a tus colegas.

### Regla 2 — Necesitás un `NPM_TOKEN`

GitHub Packages es un registry privado. Para `pnpm install`:

1. Crear un token en https://github.com/settings/tokens → "Generate new token (classic)".
2. Scopes: **solo `read:packages`** (mínimo necesario para leer).
3. Exportar en tu shell:
   ```bash
   export NPM_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```
   O agregar a `~/.npmrc`:
   ```
   //npm.pkg.github.com/:_authToken=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```
4. **Recién entonces** corré `pnpm install`.

Sin el token, vas a ver: `401 Unauthorized – GET https://npm.pkg.github.com/@mateogaviraghi/lab-shared`.

### Regla 3 — Cuando `lab-shared` cambia, actualizalo acá

Si pusheaste cambios al repo `lab-shared`, su workflow auto-publica una nueva versión (0.1.X+1). Para traerla acá:

```bash
pnpm update @lab/shared
git add package.json pnpm-lock.yaml
git commit -m "chore: bump @lab/shared"
```

Si no hacés `pnpm update`, este repo se queda con la versión vieja y empiezan a desincronizarse los schemas.

### Regla 4 — Deploy (Railway)

Railway necesita `NPM_TOKEN` como **build arg**:

1. Railway dashboard → Service → Settings → Variables.
2. Agregar `NPM_TOKEN` con el valor del PAT.
3. Marcarla como **"Available at build time"** (el Dockerfile la consume vía `ARG NPM_TOKEN`).

Si te olvidás de marcarla a build time, el build falla con `401 Unauthorized` y el deploy se cae.

## Environment

Copy `.env.example` to `.env` and fill in the values. See [`docs/07-INFRASTRUCTURE.md`](./docs/07-INFRASTRUCTURE.md) for the full env contract.

## Layout

```
src/
├── main.ts                Hono entrypoint
├── trpc/
│   ├── init.ts            tRPC server, protectedProcedure, requireAction
│   └── context.ts         Context (db, session)
├── routers/
│   ├── index.ts           appRouter (root)
│   ├── patients.ts        search, create
│   ├── orders.ts          createDraft, addPractices, confirm, cancel, list
│   ├── practices.ts       search, importCatalog
│   └── reports.ts         preview, emit, signedUrl
├── db/
│   ├── client.ts          Drizzle client (singleton)
│   ├── admin.ts           Supabase service_role client
│   ├── schema/            12 tables (patient, insurer, ub_value, practice,
│   │                      order, order_practice, result, payment,
│   │                      attachment, audit_log, lab_config, user)
│   └── queries/           Typed query helpers
├── domain/
│   ├── money/             decimal.js with HALF_UP rounding
│   ├── pricing/           NBU engine with special-act injection
│   ├── status/            Order status FSM (canTransition)
│   └── validation/        Reference-range flag computation
├── pdf/templates/         @react-pdf templates (informe seed)
├── auth/                  Supabase JWT verification, role matrix
└── config/                env (Zod), feature flags
drizzle/migrations/        SQL migrations (generated by drizzle-kit)
scripts/                   parse-nbu.ts (NBU catalog parser stub)
docs/                      Canonical project spec (00-OVERVIEW … 11-ROADMAP)
```

## Phase

We are in **Phase 0 → 1**. See [`docs/11-ROADMAP.md`](./docs/11-ROADMAP.md).
