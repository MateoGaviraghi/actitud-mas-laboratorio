# Actitud+ Laboratorio

Sistema de gestión integral del laboratorio bioquímico **Actitud+** (Santa Fe, Argentina). Monorepo con tres workspaces:

```
actitud-mas-laboratorio/
├── apps/
│   ├── back/                  ← API (Hono + tRPC + Drizzle + Supabase)
│   └── front/                 ← Admin UI (Next.js 16 + Tailwind v4)
└── packages/
    └── shared/                ← Zod schemas + TS types compartidos
```

## Setup rápido

```bash
git clone https://github.com/MateoGaviraghi/actitud-mas-laboratorio.git
cd actitud-mas-laboratorio
pnpm install
```

Después configurás los `.env` (ver `apps/back/.env.example` y `apps/front/.env.example`) y corrés:

```bash
pnpm --filter @actitud/back dev      # API en http://localhost:4000
pnpm --filter @actitud/front dev     # UI en http://localhost:3000
```

## Para devs nuevos

Leé **[`apps/back/docs/12-COLLABORATING.md`](./apps/back/docs/12-COLLABORATING.md)** — onboarding completo con setup de Supabase, workflow de git, casos típicos (agregar campo a form, etc).

## Stack y arquitectura

- Especificación completa: [`apps/back/docs/`](./apps/back/docs)
- Roadmap: [`apps/back/docs/11-ROADMAP.md`](./apps/back/docs/11-ROADMAP.md)
- Reglas de código: [`apps/back/docs/09-RULES.md`](./apps/back/docs/09-RULES.md)

## Comandos comunes

```bash
# Desarrollo (cada uno en su terminal)
pnpm --filter @actitud/back dev
pnpm --filter @actitud/front dev

# Build de todo
pnpm -r build

# Typecheck de todo
pnpm -r typecheck

# Lint de todo
pnpm -r lint
```
