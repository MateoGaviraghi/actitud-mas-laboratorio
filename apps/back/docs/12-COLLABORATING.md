# 12 — Guía de Colaboración (Onboarding del equipo)

> Este documento es la **bajada práctica** de cómo dos o más devs trabajan en el proyecto. Si te incorporás recién, leelo entero antes de tocar nada.

---

## 1. Repos y dependencias

Hay **3 repos**, pero un dev solo clona **los que va a tocar**:

| Repo | Qué hace | Lo clonás si vas a tocar… |
|---|---|---|
| [`lab-back`](https://github.com/MateoGaviraghi/lab-back) | API (Hono + tRPC + Drizzle) | endpoints, schemas DB, lógica de negocio |
| [`lab-front`](https://github.com/MateoGaviraghi/lab-front) | UI (Next.js 16) | pantallas, formularios, navegación |
| [`lab-shared`](https://github.com/MateoGaviraghi/lab-shared) | Zod schemas + types | validators que usan back y front |

> **`lab-shared` se baja del registry (GitHub Packages), no se clona** salvo que vayas a modificar un schema. Ver `docs/02-STACK.md` ADR-011 y el README de cada repo.

### Quién toca qué

- **Persona A trabaja en front:** clona solo `lab-front`. El back vive en producción (Railway) y se consume vía HTTP.
- **Persona B trabaja en back:** clona solo `lab-back`. Puede probar cambios contra el front en producción (Vercel) configurando CORS.
- **Cualquier dev modificando un schema compartido:** clona `lab-shared`, edita, pushea → workflow lo publica → en los repos consumidores corre `pnpm update @lab/shared`.
- **Trabajo full-stack (back + front al mismo tiempo):** clonás los dos. El front local (`localhost:3000`) apunta al back local (`localhost:4000`) vía `NEXT_PUBLIC_API_URL`.

---

## 2. Setup local desde cero (PRIMERA VEZ)

### 2.1 Pre-requisitos (una sola vez en tu PC)

```bash
# Node y pnpm
node --version    # debe ser ≥ 20.11.0
corepack enable
corepack prepare pnpm@9.15.4 --activate

# Git configurado
git config --global user.name "Tu Nombre"
git config --global user.email "tu@email.com"
```

### 2.2 Generar tu Personal Access Token (PAT) de GitHub

Necesario para que `pnpm install` pueda bajar `@lab/shared` del registry privado.

1. Andá a https://github.com/settings/tokens → **"Generate new token (classic)"**
2. Note: `lab-bioquimico-read-packages`
3. Expiration: 1 año
4. Scope: **solo `read:packages`** (no marques nada más)
5. Generate token → copialo (lo vas a ver una sola vez)

Guardalo en tu password manager. Si lo perdés, regenerás otro.

### 2.3 Configurar `NPM_TOKEN` en tu shell

**Windows (PowerShell):** agregalo a tu perfil para que persista entre sesiones.

```powershell
notepad $PROFILE
# Pegá esta línea al final del archivo:
$env:NPM_TOKEN = "ghp_TU_TOKEN_REAL_ACA"
```

Cerrá y abrí la terminal. Verificá:
```powershell
echo $env:NPM_TOKEN   # debería imprimir tu token
```

**Mac/Linux:** agregalo a `~/.zshrc` o `~/.bashrc`:
```bash
export NPM_TOKEN=ghp_TU_TOKEN_REAL_ACA
```

### 2.4 Clonar e instalar

```bash
cd ~/Desktop      # o donde tengas tus proyectos

# Solo el repo que vas a tocar (no los 3)
git clone https://github.com/MateoGaviraghi/lab-back.git
cd lab-back
pnpm install      # baja @lab/shared del registry usando NPM_TOKEN
```

Si `pnpm install` falla con `401 Unauthorized` → tu `NPM_TOKEN` no está bien seteado. Volvé al paso 2.3.

### 2.5 Variables de entorno locales

**El `.env` nunca se commitea.** Lo tenés que crear local. Hay un `.env.example` en cada repo con el shape.

#### Back (`lab-back/.env`)

```bash
cp .env.example .env
```

Después editás `.env` con valores reales:

```env
PORT=4000
NODE_ENV=development

# Apuntá a la base de Supabase del proyecto
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@<host>.pooler.supabase.com:6543/postgres
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...    # ⚠️ NUNCA commitear, NUNCA exponer al cliente
SUPABASE_JWT_SECRET=...

CORS_ALLOWED_ORIGINS=http://localhost:3000

# Opcionales (podés dejarlos vacíos en dev)
RESEND_API_KEY=
SENTRY_DSN=
AXIOM_TOKEN=
AXIOM_DATASET=
```

**¿De dónde saco estos valores?**
- Pedíselos a Mateo (admin del proyecto Supabase). Se comparten por canal privado (1Password, Bitwarden, mensaje directo).
- O entrá a Supabase Dashboard → Project Settings → API → ahí están las keys.

#### Front (`lab-front/.env.local`)

```bash
cp .env.example .env.local
```

```env
# Si corrés el back local: apuntá a localhost. Si querés pegarle a producción, usá la URL de Railway.
NEXT_PUBLIC_API_URL=http://localhost:4000

NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Opcionales
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_SENTRY_DSN=
```

> Las `NEXT_PUBLIC_*` se **bundlean en el cliente** — solo poné cosas que pueden ser públicas (la anon key de Supabase está diseñada para eso, la service_role NO).

### 2.6 Correr local

**Solo front (pega contra back de producción):**
```bash
cd lab-front
# en .env.local, NEXT_PUBLIC_API_URL=https://lab-back-production-7c90.up.railway.app
pnpm dev
# abrí http://localhost:3000
```

**Solo back:**
```bash
cd lab-back
pnpm dev
# API en http://localhost:4000 — probá http://localhost:4000/healthz
```

**Back + front juntos (full-stack):** dos terminales, una en cada repo, ambos en `pnpm dev`. El front en `.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:4000`.

---

## 3. Workflow de git

### 3.1 Branches

- **`main`** es la rama protegida y la que deploya a producción (Railway / Vercel cada push).
- **Nunca pushees directo a `main`** en cambios grandes. Trabajá en una branch y abrí un Pull Request.
- Branch naming sugerido:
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
# Andá a GitHub → "Compare & pull request" → asignás reviewer (al otro dev)

# 5. Cuando el PR aprueba y mergea → main se actualiza → Railway/Vercel redeploy automático
```

### 3.3 Reglas de commit

- Mensajes claros en inglés con prefijo convencional: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`.
- Un commit = un cambio coherente. No mezclar "refactor + nuevo feature + fix typo" en un commit.
- Cambios de schema DB → commit aparte con label `db-migration` en el PR.

---

## 4. Casos concretos

### 4.1 "Quiero hacer cambios solo en el front"

1. Asegurate de tener `lab-front` clonado y `pnpm install` corrido.
2. Branch:
   ```bash
   cd lab-front
   git checkout main && git pull
   git checkout -b feat/mi-cambio-front
   ```
3. Trabajá en `app/`, `components/`, lo que toque.
4. Probá local: `pnpm dev`. Si el back que necesitás ya está en producción, apuntá `NEXT_PUBLIC_API_URL` a la URL de Railway en `.env.local`.
5. Commit + push + PR.

**¿Qué pasa si necesitás un endpoint nuevo del back?** Pedíselo al dev del back. NO duplicates lógica de back en el front.

### 4.2 "Quiero hacer cambios solo en el back"

1. `lab-back` clonado, `.env` configurado contra Supabase, `pnpm install` corrido.
2. Branch:
   ```bash
   cd lab-back
   git checkout main && git pull
   git checkout -b feat/mi-cambio-back
   ```
3. Trabajá. Si tocás:
   - **Un router**: `src/routers/...`
   - **Una query**: `src/db/queries/...`
   - **Schema DB**: `src/db/schema/...` → corré `pnpm db:generate` para que Drizzle genere la migration → commit con label `db-migration`.
4. Probá local: `pnpm dev`. Pegale con curl o Postman a `http://localhost:4000/trpc/...` o levantá el front local apuntando ahí.
5. Commit + push + PR.

### 4.3 "Necesito agregar/modificar un schema en `lab-shared`"

> Esto pasa cuando un endpoint nuevo necesita un input que ni back ni front conocen todavía.

1. Cloná `lab-shared` (si no lo tenés):
   ```bash
   git clone https://github.com/MateoGaviraghi/lab-shared.git
   cd lab-shared
   pnpm install
   ```
2. Branch:
   ```bash
   git checkout -b feat/nuevo-schema
   ```
3. Editás en `src/validators/...`.
4. Build + verificá:
   ```bash
   pnpm build
   pnpm typecheck
   ```
5. Commit + push + PR a `main`.
6. **Cuando el PR mergea**, el workflow `Publish to GitHub Packages` publica automáticamente la versión nueva (v0.1.X → v0.1.X+1).
7. En `lab-back` y `lab-front`, actualizás la dep:
   ```bash
   cd ../lab-back
   pnpm update @lab/shared
   git add package.json pnpm-lock.yaml
   git commit -m "chore: bump @lab/shared"
   git push

   cd ../lab-front
   pnpm update @lab/shared
   git add package.json pnpm-lock.yaml
   git commit -m "chore: bump @lab/shared"
   git push
   ```
8. **Importante:** si alguien no hace `pnpm update`, su repo queda con el schema viejo y empiezan a desincronizarse. Si modificás un schema, **avisá al equipo por chat** para que actualicen.

### 4.4 "Trabajamos en paralelo y queremos juntar cambios"

- Usá Pull Requests. GitHub te avisa de conflictos antes de mergear.
- Si dos PRs tocan el mismo archivo, el segundo en mergear va a tener que hacer `git pull origin main` y resolver el conflicto local antes de pushear de nuevo.
- Frecuencia recomendada: pull de `main` **al inicio de cada sesión de trabajo**, así trabajás con lo más fresco.

### 4.5 "Quiero deployar mis cambios a producción"

No tenés que hacer nada manualmente. Cuando tu PR mergea a `main`:
- **Railway** detecta el push y rebuildea `lab-back` en ~2 min.
- **Vercel** detecta el push y rebuildea `lab-front` en ~1 min.

Verificás los deploys en:
- https://railway.app/dashboard → tu servicio → Deployments
- https://vercel.com/dashboard → lab-front → Deployments

Si un deploy falla, mirá el log del step en rojo. Patrones comunes:
- `ERR_PNPM_FETCH_401` → el `NPM_TOKEN` de Railway/Vercel está mal o expiró. Regenerás el PAT y actualizás la env var.
- `Type error` → algo no compila. Mirá `pnpm typecheck` local para reproducir.

---

## 5. Variables de entorno: dónde vive qué

| Variable | Local (.env) | Railway | Vercel | Notas |
|---|---|---|---|---|
| `NPM_TOKEN` | tu shell (`~/.npmrc` o profile) | ✅ build | ✅ build + runtime | mismo PAT con `read:packages` en los 3 lados |
| `DATABASE_URL` | ✅ | ✅ | ❌ | el front no toca DB directo |
| `SUPABASE_URL` | ✅ | ✅ | ❌ (usa NEXT_PUBLIC_) | |
| `SUPABASE_ANON_KEY` | ✅ | ✅ | ❌ (usa NEXT_PUBLIC_) | |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | ✅ | ❌ | **NUNCA al cliente** |
| `SUPABASE_JWT_SECRET` | ✅ | ✅ | ❌ | |
| `CORS_ALLOWED_ORIGINS` | ✅ | ✅ | ❌ | tiene que incluir el dominio del front |
| `NEXT_PUBLIC_API_URL` | ✅ | ❌ | ✅ | apunta al back |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | ❌ | ✅ | mismo valor que SUPABASE_URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | ❌ | ✅ | mismo valor que SUPABASE_ANON_KEY |

**`NEXT_PUBLIC_*` se bundlea al cliente** — solo cosas públicas. La service_role key **nunca** debe tener prefijo `NEXT_PUBLIC_`.

---

## 6. Servicios externos: quién accede a qué

| Servicio | Para qué | Quién tiene acceso |
|---|---|---|
| **Supabase** | Postgres + Auth + Storage | Mateo (admin). Si tu amigo necesita acceso a la consola, lo invitás como `Developer` desde Supabase → Settings → Team |
| **Railway** | Hosting back | Mateo (admin). Para que el amigo vea logs, lo invitás al proyecto. |
| **Vercel** | Hosting front | Mateo (admin). Para que el amigo despliegue PRs como previews, lo invitás al Team de Vercel. |
| **GitHub** | Código + Packages + Actions | Public repos (lectura abierta). Para pushear: necesita ser collaborator de cada repo. |

### Invitar al amigo a los repos de GitHub

Por cada repo (`lab-back`, `lab-front`, `lab-shared`):
1. https://github.com/MateoGaviraghi/lab-back/settings/access
2. Click "Add people"
3. Pegás su usuario o email → asignás rol (`Write` para que pueda pushear branches, abrir PRs)

Una vez que es collaborator, su PAT con `read:packages` también puede leer el package de GitHub Packages.

---

## 7. Cheat sheet — comandos diarios

```bash
# Empezar el día (cualquier repo)
git checkout main && git pull

# Branch nueva
git checkout -b feat/lo-que-hago

# Si lab-shared se actualizó
pnpm update @lab/shared

# Probar local
pnpm dev

# Antes de commit
pnpm lint        # biome check
pnpm typecheck   # tsc --noEmit

# Commit + push
git add .
git commit -m "feat(...): mensaje claro"
git push -u origin feat/lo-que-hago

# Abrir PR
# → Andá a GitHub, "Compare & pull request"
```

---

## 8. Resumen de los 3 READMEs

Cada repo tiene su propio README con detalles técnicos del setup. Si te trabás en algo específico, consultalos:

- `lab-back/README.md` — comandos, layout, env del back, REGLA ESTRICTA sobre `@lab/shared`
- `lab-front/README.md` — comandos, env del front, REGLA ESTRICTA sobre `@lab/shared`
- `lab-shared/README.md` — workflow de publish del registry

Si después de leer todo seguís sin entender algo, abrí un issue en el repo correspondiente o preguntá por chat.
