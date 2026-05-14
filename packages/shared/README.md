# `@mateogaviraghi/lab-shared`

Shared Zod schemas, TypeScript types, and constants for **lab-back** and **lab-front**.

Published to **GitHub Packages** (private npm registry) on every push to `main`.

---

## ⚠️ REGLA ESTRICTA — Cómo trabajar con este paquete

> Esta sección es **OBLIGATORIA**. Leerla antes de tocar nada. Si no la seguís, vas a romper el setup de los otros dos repos y nadie va a entender por qué.

### Regla 1 — Nunca duplicar schemas

Si necesitás validar algo que ya existe en `lab-back` o `lab-front`, **el schema vive acá**. No copy-paste a otro repo. Ese fue el motivo de existir de este paquete (ADR-011 en `lab-back/docs/02-STACK.md`).

### Regla 2 — Nunca usar `file:../lab-shared` en `lab-back` o `lab-front`

Antes funcionaba así (un symlink local). Hoy no. Los consumidores resuelven `@lab/shared` desde GitHub Packages vía un alias `npm:@mateogaviraghi/lab-shared@^0.X.0` en su `package.json`. **No cambies eso.**

### Regla 3 — Workflow de cambio

Cuando agregás o cambiás un schema:

1. Editás el archivo en `src/validators/...` (o donde corresponda).
2. Commit + push a `main` en este repo.
3. GitHub Actions corre `Publish to GitHub Packages`:
   - lint + typecheck + build
   - bump patch version automático (0.1.0 → 0.1.1 → 0.1.2 …)
   - publish al registry
   - commit del bump con `[skip ci]` para no loopear
4. En `lab-back` y `lab-front` corrés:
   ```bash
   pnpm update @lab/shared
   ```
   Eso baja la última versión. Re-commiteás el `pnpm-lock.yaml` actualizado.

### Regla 4 — Acceso al paquete

Como el paquete está en un registry privado, todos los devs y todos los CIs necesitan un **token con scope `read:packages`**:

- **Local (cada dev)**: agregar a `~/.npmrc`:
  ```
  //npm.pkg.github.com/:_authToken=ghp_TU_TOKEN
  ```
  Crear el token en https://github.com/settings/tokens → "Generate new token (classic)" → scopes: solo `read:packages`. Expiration: lo que quieras (recomendado 1 año).

- **CI (Vercel / Railway)**: setear `NPM_TOKEN` como env var. El `.npmrc` de cada repo lo lee con `${NPM_TOKEN}`.

---

## Estructura

```
src/
├── validators/        ← Zod schemas (patients, orders, lab-config, etc.)
│   └── shared/        ← primitivas (id, dni, money, …)
├── types/             ← Types inferidos de los validators
└── constants/         ← Constantes compartidas (códigos NBU especiales, etc.)
```

## Scripts

```bash
pnpm dev        # watch mode
pnpm build      # compila dist/
pnpm typecheck
pnpm lint       # biome check
```

## Cómo publicar manualmente (uso excepcional)

```bash
# Solo si necesitás un publish fuera del flow automático.
pnpm version patch       # bumpea versión
pnpm build
pnpm publish             # requiere NODE_AUTH_TOKEN con write:packages
```

Normalmente **no hace falta** — el workflow lo hace solo cuando pusheás a `main`.
