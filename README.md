# lab-shared

Shared Zod schemas, TypeScript types, and constants used by [`lab-back`](../lab-back) and [`lab-front`](../lab-front).

## What lives here

- `src/validators/` — Zod schemas for request/response shapes.
- `src/types/` — TypeScript types derived from schemas, plus shared envelopes (`ActionResult`).
- `src/constants/` — locale, timezone, NBU special codes, TTLs.

## How it's consumed

During development, `lab-back` and `lab-front` reference this package via a relative `file:` dependency:

```json
{
  "dependencies": {
    "@lab/shared": "file:../lab-shared"
  }
}
```

This requires the three repos to sit side by side on disk:

```
Desktop/
├── lab-back/
├── lab-front/
└── lab-shared/
```

For CI and production we will switch to a real registry (GitHub Packages) — tracked as a follow-up in `lab-back/docs/10-MEMORY.md`.

## Commands

```bash
pnpm install
pnpm typecheck
pnpm lint
```

## Phase

We are in **Phase 0 → 1**. See `lab-back/docs/11-ROADMAP.md`.
