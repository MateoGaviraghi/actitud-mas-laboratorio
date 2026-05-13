# lab-front

Clinical laboratory management system — **frontend** (Next.js 15). Companion repos:

- [`lab-back`](../lab-back) — Hono + tRPC API server
- [`lab-shared`](../lab-shared) — shared Zod schemas, types, constants

> The full project spec lives in [`lab-back/docs/`](../lab-back/docs).

## Stack

Next.js 15 (App Router) · React 19 · Tailwind v4 · shadcn/ui · TanStack Query · tRPC client · Supabase Auth (browser).

The front is **stateless against the database**: every read/write goes through tRPC procedures on `lab-back`. Auth tokens are issued by Supabase, stored in cookies via `@supabase/ssr`, and forwarded as `Authorization: Bearer <jwt>` on every tRPC call.

## Prerequisites

- Node ≥ 20.11.0
- pnpm ≥ 9.0.0 (`corepack enable`)
- `lab-shared` cloned as a sibling directory (`../lab-shared`)
- `lab-back` running on `http://localhost:4000` (or wherever `NEXT_PUBLIC_API_URL` points)

## Commands

```bash
pnpm install
pnpm dev               # http://localhost:3000
pnpm build
pnpm start
pnpm typecheck
pnpm lint
```

## Environment

Copy `.env.example` to `.env.local` and fill in values.

## Phase

We are in **Phase 0 → 1**. See [`lab-back/docs/11-ROADMAP.md`](../lab-back/docs/11-ROADMAP.md).
