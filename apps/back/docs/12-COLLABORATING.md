# 12 — Guía de Colaboración (Onboarding del equipo)

> Bajada práctica de cómo trabajar en el monorepo. Si te incorporás recién, leelo entero antes de tocar nada.

---

## 1. El monorepo

**Un solo repo:** `actitud-mas-laboratorio`. Tres workspaces adentro:

```
actitud-mas-laboratorio/
├── apps/
│   ├── back/                  ← API (Hono + tRPC + Drizzle + Supabase)
│   └── front/                 ← Admin UI (Next.js 16 + Tailwind v4)
└── packages/
    └── shared/                ← Zod schemas + TS types compartidos
```

Cada workspace es un paquete con su propio `package.json`. **pnpm workspaces** los conecta automáticamente:
- `@lab/shared` se referencia con `workspace:*` en back y front → resolución instantánea, sin registry.
- Un cambio en `packages/shared/src/...` se ve inmediatamente en back y front sin publish ni reinstall.

---

## 2. Setup desde cero (PRIMERA VEZ)

### 2.1 Pre-requisitos (una sola vez en tu PC)

```bash
node --version    # >= 20.11.0
corepack enable
corepack prepare pnpm@9.15.4 --activate

git config --global user.name "Tu Nombre"
git config --global user.email "tu@email.com"
```

### 2.2 Clonar e instalar

```bash
cd ~/Desktop      # o donde tengas tus proyectos
git clone https://github.com/MateoGaviraghi/actitud-mas-laboratorio.git
cd actitud-mas-laboratorio
pnpm install
```

**Eso es todo.** No hay PAT, no hay NPM_TOKEN. pnpm resuelve `@lab/shared` desde el workspace local.

### 2.3 Variables de entorno

Cada app tiene su `.env.example`. Lo copiás y completás con valores reales.

#### Back (`apps/back/.env`)

```bash
cd apps/back
cp .env.example .env
```

Después editás `.env`:

```env
PORT=4000
NODE_ENV=development

# Supabase del proyecto
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<host>.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...    # NUNCA commitear, NUNCA exponer al cliente
SUPABASE_JWT_SECRET=...

CORS_ALLOWED_ORIGINS=http://localhost:3000

# Opcionales en dev
RESEND_API_KEY=
SENTRY_DSN=
AXIOM_TOKEN=
AXIOM_DATASET=
```

**De donde saco estos valores?** Pediselos a Mateo (admin del proyecto Supabase) por canal privado (password manager, mensaje directo). No por email, no por commit.

#### Front (`apps/front/.env.local`)

```bash
cd apps/front
cp .env.example .env.local
```

```env
# Apuntá al back local si estas corriendo todo, o al de producción si solo trabajas en front
NEXT_PUBLIC_API_URL=http://localhost:4000

NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_SENTRY_DSN=
```

> Las `NEXT_PUBLIC_*` se bundlean en el cliente — solo poné cosas que pueden ser públicas (la anon key de Supabase está diseñada para eso, la service_role NO).

### 2.4 Correr local

Desde la **raíz del monorepo**:

```bash
# Solo back
pnpm back:dev          # API en http://localhost:4000

# Solo front
pnpm front:dev         # UI en http://localhost:3000

# Los dos en paralelo: dos terminales, una con cada comando
```

O equivalente:
```bash
pnpm --filter @actitud/back dev
pnpm --filter @actitud/front dev
```

---

## 3. Workflow de git

### 3.1 Branches

- **`main`** es la rama protegida y la que deploya a producción (Railway / Vercel cada push).
- **Nunca pushees directo a `main`** en cambios grandes. Trabajá en una branch y abrí un Pull Request.
- Branch naming:
  - `feat/<slug>` — nuevo feature (ej. `feat/orden-anulacion`)
  - `fix/<slug>` — bug fix (ej. `fix/pricing-redondeo`)
  - `chore/<slug>` — refactor, deps, docs

### 3.2 Flow típico

```bash
# 1. Antes de empezar, sincronizá main
git checkout main
git pull origin main

# 2. Branch nueva
git checkout -b feat/mi-feature

# 3. Trabajá, commiteá
git add .
git commit -m "feat(orders): add cancellation flow"

# 4. Push y abrí PR
git push -u origin feat/mi-feature
# Andá a GitHub → "Compare & pull request" → asignás reviewer

# 5. Cuando el PR mergea → main se actualiza → Railway/Vercel redeploy automatico
```

### 3.3 Reglas de commit

- Mensajes en inglés con prefijo convencional: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- Un commit = un cambio coherente. Si tocaste back + shared + front en una misma feature, podés hacer:
  - **Un solo commit** que toque los 3 (lo permite el monorepo, esa es su gracia), o
  - **Tres commits separados** si querés historia más granular.
- Cambios de schema DB → commit aparte con label `db-migration` en el PR.

---

## 4. Casos concretos

### 4.1 "El cliente pide agregar un campo a un formulario"

Ejemplo: agregar `obra social secundaria` al form de paciente.

**Un solo PR**, tocás los 3 lugares y commiteás:

```bash
git checkout -b feat/patient-secondary-insurer

# 1. Schema (Zod)
# Editás packages/shared/src/validators/patients.ts
#   agregás: secondaryInsurerId: idSchema.optional()

# 2. Back: DB + query
# Editás apps/back/src/db/schema/patient.ts (nueva columna)
pnpm --filter @actitud/back db:generate    # Drizzle genera la migration SQL
# Editás apps/back/src/db/queries/patients.ts (insertar el campo)

# 3. Front: UI
# Editás apps/front/components/domain/patient-form.tsx (nuevo input)

# 4. Verificar todo compila
pnpm typecheck   # corre typecheck en los 3 workspaces

# 5. Commit + push + PR
git add .
git commit -m "feat(patients): add secondaryInsurerId"
git push -u origin feat/patient-secondary-insurer
```

**Una sola revisión, un solo PR, un solo deploy.** No hay que esperar workflows, no hay que `pnpm update`, no hay versiones que coordinar.

### 4.2 "Cambios solo en front"

```bash
git checkout -b feat/mi-cambio-front
# Trabajás en apps/front/...
pnpm front:dev   # probás local
git commit -am "feat(front): mensaje"
git push -u origin feat/mi-cambio-front
# Abrí PR
```

### 4.3 "Cambios solo en back"

```bash
git checkout -b feat/mi-cambio-back
# Trabajás en apps/back/...
pnpm back:dev   # probás local
git commit -am "feat(back): mensaje"
git push -u origin feat/mi-cambio-back
# Abrí PR
```

### 4.4 "Trabajamos en paralelo"

- Usá Pull Requests. GitHub te avisa de conflictos antes de mergear.
- Si dos PRs tocan el mismo archivo, el segundo en mergear va a tener que hacer `git pull origin main` y resolver el conflicto local.
- Frecuencia recomendada: `git pull origin main` al inicio de cada sesión.

### 4.5 "Deploy a producción"

Automático. Cuando tu PR mergea a `main`:
- **Railway** detecta el push y rebuildea el back en ~2 min.
- **Vercel** detecta el push y rebuildea el front en ~1 min.

Verificás en:
- https://railway.app/dashboard → tu servicio → Deployments
- https://vercel.com/dashboard → actitud-mas-laboratorio → Deployments

---

## 5. Variables de entorno: dónde vive qué

| Variable | Local | Railway | Vercel | Notas |
|---|---|---|---|---|
| `DATABASE_URL` | apps/back/.env | si | no | el front no toca DB directo |
| `SUPABASE_URL` | apps/back/.env | si | no (usa NEXT_PUBLIC_) | |
| `SUPABASE_ANON_KEY` | apps/back/.env | si | no (usa NEXT_PUBLIC_) | |
| `SUPABASE_SERVICE_ROLE_KEY` | apps/back/.env | si | no | NUNCA al cliente |
| `SUPABASE_JWT_SECRET` | apps/back/.env | si | no | |
| `CORS_ALLOWED_ORIGINS` | apps/back/.env | si | no | tiene que incluir el dominio del front |
| `NEXT_PUBLIC_API_URL` | apps/front/.env.local | no | si | apunta al back |
| `NEXT_PUBLIC_SUPABASE_URL` | apps/front/.env.local | no | si | mismo valor que SUPABASE_URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | apps/front/.env.local | no | si | mismo valor que SUPABASE_ANON_KEY |

**`NEXT_PUBLIC_*` se bundlea al cliente** — solo cosas públicas. La service_role key **nunca** debe tener prefijo `NEXT_PUBLIC_`.

---

## 6. Servicios externos: quién accede a qué

| Servicio | Para qué | Cómo dar acceso |
|---|---|---|
| **Supabase** | Postgres + Auth + Storage | Project Settings → Team → Invite → asignar `Developer` |
| **Railway** | Hosting back | Settings → Members → Invite → enviar mail |
| **Vercel** | Hosting front | Team Settings → Members → Invite |
| **GitHub** | Código + Actions | https://github.com/MateoGaviraghi/actitud-mas-laboratorio/settings/access → "Add people" → role `Write` |

---

## 7. Cheat sheet — comandos diarios

```bash
# Empezar el día
git checkout main && git pull

# Branch nueva
git checkout -b feat/lo-que-hago

# Trabajar local
pnpm back:dev     # API
pnpm front:dev    # UI (otra terminal)

# Antes de commit
pnpm typecheck    # tsc --noEmit en los 3 workspaces
pnpm lint         # biome check en los 3 workspaces

# Commit + push
git add .
git commit -m "feat(...): mensaje claro"
git push -u origin feat/lo-que-hago

# Abrir PR en GitHub
```

---

## 8. Configuración de hosting (referencia)

> El proyecto está hosteado en **dos providers**: front en Vercel, back en Railway. Combinación pensada para usar lo mejor de cada uno: Vercel es óptimo para Next.js (SSR, edge, preview deployments) y Railway corre el back como proceso permanente (cero cold starts).

### Vercel (front)

- **Repo:** `MateoGaviraghi/actitud-mas-laboratorio`
- **Root Directory:** `apps/front`
- **Framework Preset:** Next.js (detectado automáticamente)
- **Install / Build Command:** los toma de `apps/front/vercel.json` (corre `cd ../.. && pnpm install` para resolver el workspace)
- **Variables (Production / Preview / Development):**
  - `NEXT_PUBLIC_API_URL` → URL pública del back en Railway
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `NEXT_PUBLIC_POSTHOG_KEY` (opcional)
  - `NEXT_PUBLIC_SENTRY_DSN` (opcional)

### Railway (back)

- **Repo:** mismo `MateoGaviraghi/actitud-mas-laboratorio` (Railway clona el monorepo entero)
- **Root Directory:** `/` (raíz del monorepo, vacío o `/`)
- **Builder:** Dockerfile
- **Dockerfile Path:** `apps/back/Dockerfile`
- **Healthcheck Path:** `/healthz` (timeout 30s)
- **Variables:**
  - `NODE_ENV=production`
  - `DATABASE_URL`
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `SUPABASE_JWT_SECRET` (puede ir vacío)
  - `CORS_ALLOWED_ORIGINS` (incluí el dominio del front en Vercel: `http://localhost:3000,https://actitud-front.vercel.app,...`)
  - `RESEND_API_KEY` (opcional)
  - `SENTRY_DSN`, `AXIOM_TOKEN`, `AXIOM_DATASET` (opcionales)

### Migrar a otro provider (futuro)

El back es Hono, vendor-neutral. Para mover de Railway a Vercel/Fly/AWS:
- Para Vercel serverless: usar `hono/vercel` adapter en un nuevo `api/index.ts` que wrapee `src/app.ts`.
- Para Fly / AWS / cualquier Node permanente: ya está hecho — `src/main.ts` usa `@hono/node-server`.
- Cambio total: ~5 líneas. La lógica de negocio no se toca.

---

Si después de leer todo seguís sin entender algo, abrí un issue en el repo o preguntá por chat.
