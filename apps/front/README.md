# @actitud/front

Frontend (admin UI) del laboratorio Actitud+. Workspace dentro del monorepo [`actitud-mas-laboratorio`](../../).

> Spec completa: [`../back/docs/`](../back/docs). Empezá por [`../back/docs/12-COLLABORATING.md`](../back/docs/12-COLLABORATING.md) si sos un dev nuevo.

## Stack

Next.js 16 (App Router) · React 19 · Tailwind v4 · shadcn/ui · TanStack Query · tRPC client · Supabase Auth (browser).

El front es **stateless contra la base de datos**: todo I/O pasa por procedimientos tRPC del back. El JWT de Supabase se guarda en cookies via `@supabase/ssr` y se forwardea como `Authorization: Bearer <jwt>` en cada call.

## Comandos

Desde la **raíz del monorepo**:

```bash
pnpm front:dev                       # http://localhost:3000
pnpm --filter @actitud/front build
pnpm --filter @actitud/front start
pnpm --filter @actitud/front typecheck
pnpm --filter @actitud/front lint
```

O desde `apps/front/`:

```bash
pnpm dev
pnpm build
# ...
```

## Variables de entorno

Copiá `.env.example` a `.env.local` y completá los valores. Quick reference en [`../back/docs/12-COLLABORATING.md`](../back/docs/12-COLLABORATING.md) sección 5.

Importante: el back tiene que estar corriendo (local en `:4000` o el de producción en Railway) para que las llamadas tRPC respondan. Apuntá `NEXT_PUBLIC_API_URL` al que quieras consumir.

## `@lab/shared`

Se referencia con `workspace:*` — pnpm lo resuelve directo desde `packages/shared/` sin registry, sin auth, sin nada. Cualquier cambio que hagas en `packages/shared/src/...` se ve inmediatamente acá.

## Phase

**Phase 0 → 1.** Ver [`../back/docs/11-ROADMAP.md`](../back/docs/11-ROADMAP.md).
