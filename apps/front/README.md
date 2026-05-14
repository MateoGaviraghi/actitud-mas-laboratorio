# lab-front

Clinical laboratory management system — **frontend** (Next.js 15). Companion repos:

- [`lab-back`](../lab-back) — Hono + tRPC API server
- [`lab-shared`](../lab-shared) — shared Zod schemas, types, constants

> The full project spec lives in [`lab-back/docs/`](../lab-back/docs).
>
> **¿Sos un dev nuevo en el proyecto?** Leé primero [`lab-back/docs/12-COLLABORATING.md`](https://github.com/MateoGaviraghi/lab-back/blob/main/docs/12-COLLABORATING.md) — onboarding completo (setup local, env vars, workflow de git, casos típicos).

## Stack

Next.js 15 (App Router) · React 19 · Tailwind v4 · shadcn/ui · TanStack Query · tRPC client · Supabase Auth (browser).

The front is **stateless against the database**: every read/write goes through tRPC procedures on `lab-back`. Auth tokens are issued by Supabase, stored in cookies via `@supabase/ssr`, and forwarded as `Authorization: Bearer <jwt>` on every tRPC call.

## Prerequisites

- Node ≥ 20.11.0
- pnpm ≥ 9.0.0 (`corepack enable`)
- **`NPM_TOKEN` env var** con scope `read:packages` (ver "REGLA ESTRICTA" abajo)
- `lab-back` corriendo en `http://localhost:4000` (o donde apunte `NEXT_PUBLIC_API_URL`)

> **Ya no hace falta clonar `lab-shared`.** Se baja del registry de GitHub Packages.

## Commands

```bash
export NPM_TOKEN=ghp_xxxxx   # token de GitHub con scope read:packages
pnpm install
pnpm dev                     # http://localhost:3000
pnpm build
pnpm start
pnpm typecheck
pnpm lint
```

## Environment

Copy `.env.example` to `.env.local` and fill in values.

---

## ⚠️ REGLA ESTRICTA — Cómo trabajar con `@lab/shared`

> Estas reglas son **OBLIGATORIAS**. Si no las seguís, `pnpm install` va a fallar, los deploys de Vercel se van a caer, o los schemas se van a desincronizar con el back.

### Regla 1 — El paquete viene del registry, no del filesystem

`package.json` declara:

```json
"@lab/shared": "npm:@mateogaviraghi/lab-shared@^0.1.0"
```

Eso es **alias**: el código sigue importando `from '@lab/shared/...'`, pero pnpm baja el paquete real (`@mateogaviraghi/lab-shared`) desde **GitHub Packages** (`https://npm.pkg.github.com`).

**Nunca vuelvas a `file:../lab-shared`.** Rompe Vercel y a tus colegas.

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

Si no hacés `pnpm update`, este repo se queda con la versión vieja y los formularios empiezan a aceptar inputs que el back rechaza (o viceversa).

### Regla 4 — Deploy (Vercel)

Vercel necesita `NPM_TOKEN` como **env var del proyecto**:

1. Vercel dashboard → Project → Settings → Environment Variables.
2. Agregar `NPM_TOKEN` con el valor del PAT.
3. Aplicar a Production, Preview y Development.

Si te olvidás, el build de Vercel falla con `401 Unauthorized` durante `pnpm install`.

## Phase

We are in **Phase 0 → 1**. See [`lab-back/docs/11-ROADMAP.md`](../lab-back/docs/11-ROADMAP.md).
