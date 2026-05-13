# Cloud Setup Checklist (Phase 0)

> This is the human-only part of Phase 0. The three repos are scaffolded and
> compile locally. To finish Phase 0 you need to provision the cloud services
> below and wire their secrets into `.env` files locally and into each repo's
> GitHub Actions / hosting provider as deploy secrets.

Status legend: `[ ]` not done · `[x]` done.

## 1. GitHub repos

Open a shell in `C:\Users\mateo\Desktop\` and decide your GitHub username/org
(replace `YOUR_USER` below).

```bash
# lab-back (this folder is currently lab-bioquimico/ — optional rename first)
cd lab-bioquimico   # or rename to lab-back
gh repo create YOUR_USER/lab-back --private --source=. --remote=origin
git push -u origin main

# lab-front
cd ../lab-front
gh repo create YOUR_USER/lab-front --private --source=. --remote=origin
git push -u origin main

# lab-shared
cd ../lab-shared
gh repo create YOUR_USER/lab-shared --private --source=. --remote=origin
git push -u origin main
```

Then enable branch protection on `main` for each (Settings → Branches):

- Require pull request before merging.
- Require status checks to pass (the `ci` workflow).
- Require linear history.

- [x] `lab-back` repo created and pushed (2026-05-13) — private
- [x] `lab-front` repo created and pushed (2026-05-13) — private
- [x] `lab-shared` repo created and pushed (2026-05-13) — **public** so
      GITHUB_TOKEN can clone it from the other repos' CI without a PAT
- [x] CI green in all three (2026-05-13)
- [ ] ~~Branch protection enabled on all three~~ **Deferred:** GitHub Free
      blocks branch protection / rulesets on private repos. Revisit when
      a second dev joins (options: GitHub Pro USD 4/mo, or flip lab-back
      and lab-front to public).

## 2. Supabase

Create one Supabase organization (free), and inside it **two projects**: one
for staging and one for production. Keep them in `sa-east-1` (São Paulo) on
the Pro plan; the free tier works for staging.

For each project, after creation:

1. Settings → API: copy `URL`, `anon public key`, `service_role secret`.
2. Settings → API → JWT Settings: copy `JWT Secret` (used to verify tokens).
3. Auth → Providers → Email: enable, set redirect to your front URL.
4. Auth → URL Configuration: site URL = your front URL.
5. SQL editor → run the migration (`drizzle/migrations/0000_silent_vengeance.sql`).
   Or wire `pnpm db:push` to point at the project and run it.

Fill in `lab-bioquimico/.env`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_JWT_SECRET=...
CORS_ALLOWED_ORIGINS=http://localhost:3000,https://lab-front.vercel.app
```

Fill in `lab-front/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

Then push the schema to your Supabase staging DB:

```bash
cd lab-back
DATABASE_URL=<staging-url> pnpm db:push
```

- [x] Staging project created (`qlimattbevzbxgrcweba.supabase.co`, region sa-east-1)
- [ ] Production project — deferred. Staging is in use; production created when
      we get closer to Phase 4 (Productionization).
- [x] Schema aligned with the existing DB (no migration run — adapted Drizzle
      to match the 12 tables + doctor + bigint PKs that were already there
      from a previous attempt). 142 rows of demo data preserved as seed.
- [x] `.env` filled in lab-back (2026-05-13)
- [x] `.env.local` filled in lab-front (2026-05-13)
- [x] Runtime smoke test: lab-back queries Supabase via tRPC and returns
      the seeded patient row (2026-05-13)

### 2.1 Create your first admin user

In Supabase Auth → Users → "Invite user", invite your own email. After you
accept and set a password, run this SQL in the project's SQL editor to give
yourself the `admin` role:

```sql
update auth.users
set raw_app_meta_data = jsonb_set(coalesce(raw_app_meta_data, '{}'::jsonb), '{role}', '"admin"')
where email = 'gaviraghimateo@gmail.com';

-- Then insert the project-side user row:
insert into "user" (id, email, display_name, role, active)
select id, email, 'Mateo', 'admin', true
from auth.users
where email = 'gaviraghimateo@gmail.com';
```

- [ ] First admin user created and role attached

## 3. Railway (lab-back)

> Originally specced for Fly.io. Owner had a paid Railway plan and preferred
> using it. Switched to Railway with a portable Dockerfile that clones
> `lab-shared` at build time so no host-side sibling path is required.

- [x] Project created from `MateoGaviraghi/lab-back` (2026-05-13)
- [x] Env vars set (DATABASE_URL, SUPABASE_*, CORS_ALLOWED_ORIGINS)
- [x] Public domain generated: <https://lab-back-production-7c90.up.railway.app>
- [x] `/healthz` returns `{ok: true}`
- [x] `/trpc/patients.search` returns seeded data from Supabase

### 3.1 Fly.io (deferred reference)

```bash
cd lab-bioquimico   # the back
flyctl auth login
flyctl launch --name lab-back --region gru --no-deploy
# (fly.toml is already in the repo, accept it)

# Set secrets (paste values, never commit):
flyctl secrets set \
  DATABASE_URL='...' \
  SUPABASE_URL='...' \
  SUPABASE_ANON_KEY='...' \
  SUPABASE_SERVICE_ROLE_KEY='...' \
  SUPABASE_JWT_SECRET='...' \
  CORS_ALLOWED_ORIGINS='https://lab-front.vercel.app'

flyctl deploy
flyctl status
curl https://lab-back.fly.dev/healthz
```

- [ ] Fly app created
- [ ] Secrets set
- [ ] First deploy green, `/healthz` returns `{ok:true,...}`

## 4. Vercel (lab-front)

```bash
cd ../lab-front
vercel link              # link to a new project named lab-front
vercel env add NEXT_PUBLIC_API_URL production       # https://lab-back.fly.dev
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel deploy --prod
```

Then in Vercel dashboard → Project → Settings → Domains, set `app.tudominio.com`
or leave the `*.vercel.app` URL for now.

- [ ] Vercel project linked
- [ ] Env vars added (production + preview)
- [ ] First deploy green, can hit `/login`

## 5. Observability (optional in Phase 0, required by Phase 4)

- [ ] **Sentry** — create org + 2 projects (`lab-back-node`, `lab-front-nextjs`).
      Copy DSNs into env. Wire SDK in Phase 1.
- [ ] **Axiom** — create dataset `lab-logs`. Copy `AXIOM_TOKEN` + `AXIOM_DATASET`.
- [ ] **PostHog** — create project. Copy `NEXT_PUBLIC_POSTHOG_KEY`.
- [ ] **Better Stack** — uptime monitor on `https://lab-back.fly.dev/healthz`,
      1-minute check, alert email + WhatsApp.

## 6. GitHub Actions secrets

For each repo, add the secrets the workflow needs. CI doesn't need DB access
in Phase 0 — only later when we add an integration test job.

`lab-back/.github/workflows/ci.yml` already does a sibling checkout of
`lab-shared`. If your GitHub user has both repos public you can skip auth; if
private, add `secrets.GH_PAT` with `repo` scope and update the workflow to
use it.

- [ ] CI green in all three repos

## 7. Client gaps to unblock

These are tracked in `docs/10-MEMORY.md` — they block real go-live, not the
infrastructure setup.

- [ ] **GAP-01** — legal titularity of the lab (legal name, CUIT, address,
      phone, signing professional name + matrícula + signature PNG).
- [ ] **GAP-02** — UB values per insurer (at minimum: Particular + IAPOS).
- [ ] **GAP-03** — copay rule per insurer (default 0 if not specified).

## When all boxes are checked

You're at the end of Phase 0. Move to Phase 1 — see
[`docs/11-ROADMAP.md`](./11-ROADMAP.md).
