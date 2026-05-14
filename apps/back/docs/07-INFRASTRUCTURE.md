# 07 — Infrastructure

> Hosting, environments, CI/CD, observability, backups, cost projection.

## Environments

| Env | Purpose | Domain | DB |
|---|---|---|---|
| Local | Developer machines | `localhost:3000` | Local Postgres (Docker) or Supabase local |
| Preview | Per-PR ephemeral | `lab-bio-{branch}.vercel.app` | Dedicated Supabase preview project (or branched DB on Pro) |
| Staging | Pre-prod mirror | `staging.lab-bio.app` | Separate Supabase project, seeded fixtures |
| Production | Live lab | `app.lab-bio.app` (TBD) | Supabase prod project |

Custom domain configured once the legal lab name is confirmed.

## Hosting Topology

```
┌────────────────────┐
│      Vercel        │
│  (Next.js 15)      │
│  - Edge: static    │
│  - Node: SSR+SA+PDF│
└─────────┬──────────┘
          │
          ├─────► Supabase (us-east-1 free tier → sa-east-1 once Pro)
          │         ├─ Postgres
          │         ├─ Auth
          │         └─ Storage
          │
          ├─────► Resend (transactional email)
          │
          ├─────► Sentry (errors)
          │
          ├─────► Axiom (logs)
          │
          └─────► PostHog (product analytics)
```

## CI / CD

### Pipeline (GitHub Actions, per PR)

1. `pnpm install --frozen-lockfile`
2. `pnpm biome check .` (lint + format)
3. `pnpm tsc --noEmit` (type check)
4. `pnpm vitest run` (unit tests, including pricing engine + money helpers)
5. `pnpm drizzle-kit generate` — fail if schema diff not committed
6. `pnpm playwright test` (e2e on main flows — order creation, result entry, PDF emission)
7. Vercel preview deploy (auto)
8. Lighthouse CI on preview (perf budgets enforced)

### Required checks for merge to `main`

- All steps above green
- 1 code review approval
- No merge conflicts
- Schema migrations reviewed separately (sql review label)

### Deploy

- `main` → auto-deploy to **staging**, then **production** after a 5-minute soak.
- A `revert` button in the Vercel dashboard is the canonical rollback. No DB rollback by default — migrations are forward-only.
- Production secrets are managed in Vercel encrypted env vars; mirrored to a 1Password vault for the team.

## Database Migration Strategy

- Drizzle generates SQL into `lib/db/migrations/{ts}_{name}.sql`.
- Each migration is reviewed in a separate PR (label: `db-migration`).
- Migrations are **forward-only**. Reverting requires a new migration.
- Destructive changes (drop column, rename column) follow the **expand-then-contract** pattern:
  1. Add new column / table.
  2. Backfill data in code.
  3. Switch reads.
  4. Switch writes.
  5. Drop old column in a later release.

This is overkill for V1 with one user, but is the right habit to build from day one.

## Backups

| Layer | Strategy | Retention |
|---|---|---|
| Supabase managed daily backup | Automatic (Pro tier) | 7 days (free) / 14 days (Pro) |
| Weekly pg_dump to S3 | GitHub Actions cron, encrypted with SOPS | 90 days |
| Storage bucket replication | Manual quarterly snapshot (V2) | 1 year |
| Quarterly restore drill | Restore staging from prod backup, verify schema + counts | n/a |

Anyone on the team must be able to run the restore drill from the runbook.

## Secrets Management

- Vercel env vars per environment (Production / Preview / Development).
- 1Password vault for the team mirror (so onboarding doesn't need Vercel dashboard).
- No secrets in the repo. `.env.example` documents required keys; `pnpm tsx scripts/check-env.ts` validates at startup.

Required env vars:
- `DATABASE_URL` (Supabase connection pooler)
- `DIRECT_URL` (Supabase direct connection, for migrations)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `RESEND_API_KEY`
- `SENTRY_DSN`, `SENTRY_AUTH_TOKEN`
- `AXIOM_TOKEN`, `AXIOM_DATASET`
- `POSTHOG_KEY`, `POSTHOG_HOST`
- `PDF_SIGNING_SECRET` (HMAC for short-lived PDF tokens)
- `BETTERSTACK_HEARTBEAT_URL`

## Observability

| Signal | Tool | Use |
|---|---|---|
| Errors | Sentry | Stack traces, breadcrumbs, source maps. PII scrubbed via `beforeSend`. |
| Logs | Axiom | Structured JSON. Query "show me all PDF emit errors today". |
| Product analytics | PostHog | Funnel for order creation, drop-off points, session replays (no PII). |
| Web vitals | Vercel Speed Insights | LCP/INP/CLS by route. |
| Uptime | Better Stack | Pings `/api/healthz` every 60s; alerts owner via email + WhatsApp. |
| Custom metrics | Axiom | Pricing engine duration, PDF render duration, query timing. |

## Cron / Scheduled Jobs

| Job | Cadence | Where |
|---|---|---|
| Healthz ping | 60s | Better Stack |
| Weekly pg_dump | Sunday 04:00 ART | GitHub Actions |
| Stale draft cleanup | Daily 03:00 ART | Vercel Cron → Server Action |
| UB value reminder | Monthly 1st | Email to admin (V1.1) |
| Backup verification drill | Quarterly | Manual, follows runbook |

## Cost Projection

### Year 1 (single small lab, free tiers)

| Service | Plan | Monthly |
|---|---|---|
| Vercel | Hobby | USD 0 |
| Supabase | Free | USD 0 |
| Resend | Free (100/day) | USD 0 |
| Sentry | Developer | USD 0 |
| Axiom | Free (500GB/mo) | USD 0 |
| PostHog | Free (1M events) | USD 0 |
| Better Stack | Free | USD 0 |
| GitHub | Free | USD 0 |
| Domain | annual | ~USD 1/mo amortized |
| **Total** | | **~USD 1/mo** |

### Year 2 (scaling, paid tiers when justified)

| Service | Plan | Monthly |
|---|---|---|
| Vercel | Pro | USD 20 |
| Supabase | Pro | USD 25 |
| Resend | Pro | USD 20 (if email volume exceeds free) |
| Sentry | Team | USD 26 |
| PostHog | Free (still) | USD 0 |
| Axiom | Free (still) | USD 0 |
| Better Stack | Pro | USD 10 |
| Domain | annual | ~USD 1 |
| **Total** | | **~USD 100/mo** |

USD 100/mo is far below the threshold to consider self-hosting or different vendors.

## Domain & Email Setup (deployment-time checklist)

1. Register the chosen domain (probably `.com.ar` or `.com`).
2. Verify in Vercel; assign A/CNAME records.
3. Verify domain in Resend (DKIM + SPF + DMARC) — entregabilidad correcta para AR.
4. Create `noreply@` and `admin@` mailboxes (Resend or external).
5. Wire `from` and `reply-to` defaults in email templates.

## Disaster Recovery

| Scenario | RTO | RPO | Plan |
|---|---|---|---|
| Vercel outage | 1h | 0 | Status page; consider Cloudflare Pages mirror in V2. |
| Supabase outage | 2h | < 1h | Wait it out (rare). Critical: announce to staff to keep paper-pad fallback. |
| Accidental data delete | 1h | 24h | Restore from latest Supabase managed backup to a new branch DB, point app to it after verification. |
| Source loss | n/a | 0 | GitHub is canonical; 2 maintainers always have local clones. |
| Storage bucket loss | 24h | 7d | PDFs are regeneratable from order data; rerun batch. |

## On-Call (informal)

In V1 there is no on-call rotation. The owner is alerted via Better Stack; if the system is critical to operations and remains down, the team rolls back. We will revisit this once a second client comes onboard.
