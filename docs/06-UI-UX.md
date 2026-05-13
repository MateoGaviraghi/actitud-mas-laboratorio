# 06 — UI / UX

> Design principles, tokens, key flows, component map, accessibility, and performance targets.

## Design Direction

> **"Linear × Stripe Dashboard × clinical IDE."**

A dense, keyboard-friendly, professional operations UI — not a marketing surface. The aesthetic should communicate **precision** (it's a lab) and **calm** (the operators are under time pressure all day). No chrome, no novelty illustrations, no Material drop-shadows. Tight typography, surgical use of color, generous spacing inside groups but tight between rows.

## Five Design Principles

1. **Calibrated Density.** Show many fields, but separate them with whitespace and weight, not lines.
2. **Keyboard First.** Every primary action has a shortcut. Every list has `j/k` and `/`. `⌘K` is global.
3. **Color With Purpose.** Neutrals everywhere. Color = state (success, warning, danger). Never decorative.
4. **One Primary Action Per Screen.** Filled button = primary. Outline = secondary. Ghost = tertiary.
5. **Optimistic + Reversible.** Mutations apply instantly with a quiet toast. Errors revert and explain.

## Tokens

### Color (semantic, mapped to HSL scales)

```
--neutral-50 → --neutral-950  (12 stops, OKLCH for perceptual uniformity)

--primary           = blue-600     (#2563EB) — buttons, focus rings, links
--success           = emerald-600  (#059669) — authorized, ok results
--warning           = amber-500    (#F59E0B) — pending authorization, abnormal-low
--danger            = red-600      (#DC2626) — errors, critical results, anulada
--info              = sky-500      (#0EA5E9) — informational toasts

Surfaces:
  --bg              = neutral-50 (light) / neutral-950 (dark)
  --bg-elevated     = neutral-0  / neutral-900
  --border          = neutral-200 / neutral-800
  --border-strong   = neutral-300 / neutral-700

Text:
  --fg              = neutral-950 / neutral-50
  --fg-muted        = neutral-600 / neutral-400
  --fg-subtle       = neutral-500 / neutral-500
```

Every interactive element has `:focus-visible` ring of `--primary` with 2px offset and 2px ring.

### Typography

| Token | Value | Use |
|---|---|---|
| `--font-sans` | Inter Variable | All UI |
| `--font-mono` | JetBrains Mono | Codes, IDs, money, results |
| `--text-display` | 32 / 40, tracking -0.02em | Page hero (rare) |
| `--text-h1` | 24 / 32, tracking -0.015em | Page titles |
| `--text-h2` | 20 / 28 | Section headers |
| `--text-h3` | 16 / 24 | Subsection |
| `--text-body` | 14 / 20 | Default body |
| `--text-caption` | 12 / 16, tracking 0.01em | Helper, labels |
| `--text-mono` | 13 / 18 | Codes, IDs, money |

Font features: `font-variant-numeric: tabular-nums` everywhere a number can change (totals, prices, ages).

### Spacing & Radius

```
Scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 (px)
Radius: --r-sm 4, --r-md 6, --r-lg 12, --r-pill 999
Elevation: --shadow-sm, --shadow-md, --shadow-lg (subtle blue tint, < 8% opacity)
```

### Motion

```
--ease-out:  cubic-bezier(0.2, 0.8, 0.2, 1)
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)
--dur-fast:  120ms
--dur-base:  180ms
--dur-slow:  260ms
```

Hard rule: nothing over 300ms. Page-level transitions are off — they feel slow in admin UIs.

## App Shell

```
┌──────────────────────────────────────────────────────────────────────┐
│ ▌                                                                    │
│ ▌ Sidebar (64px collapsed / 240px expanded)                          │
│ ▌                                                                    │
│ ▌  ⌂  Inicio                                                         │
│ ▌  📋 Órdenes                                                         │
│ ▌  👤 Pacientes                                                       │
│ ▌  🧪 Prácticas                                                       │
│ ▌  🏥 Obras Sociales                                                  │
│ ▌  📊 Reportes                                                        │
│ ▌  ─────                                                             │
│ ▌  ⚙  Admin                                                          │
│ ▌                                                                    │
│ ▌  user pill (bottom)                                                │
└──────────────────────────────────────────────────────────────────────┘
```

Topbar: breadcrumb + global search input (cmdk trigger) + theme toggle + notifications. Persistent, 48px tall.

Page region: max-width `1440px` content with `48px` side padding on ≥`1280px`; full width below.

## Pantallas Clave

### 1. Dashboard `/`

Three rows:

- **KPI cards** (4): Órdenes hoy · Recaudación hoy · Pendientes de autorización · Promedio por orden.
- **Recent orders** (last 10) — clickable rows with status pill.
- **Charts row** — orders per day (30 days) and revenue split particular vs OS.

```
┌─────────────────────────────────────────────────────────────┐
│ Buen día, Gonzalo. Esto es lo que pasó hoy.                │
│                                                             │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                │
│ │ 23     │ │ $123K  │ │ 4      │ │ $5.4K  │                │
│ │ Órdenes│ │ Recaud.│ │ Pend.  │ │ Promed.│                │
│ └────────┘ └────────┘ └────────┘ └────────┘                │
│                                                             │
│ Órdenes recientes                                ver todas →│
│ ┌─────────────────────────────────────────────────────────┐│
│ │ #00042  Villareal, Z.  IAPOS    14:30  ⏳ Pendiente    ││
│ │ #00041  Gomez, R.      Particular 14:12  ✓ Emitida    ││
│ │ ...                                                     ││
│ └─────────────────────────────────────────────────────────┘│
│                                                             │
│ Órdenes por día        ──        Recaudación split          │
│ [line chart 30d]                  [donut particular/OS]     │
└─────────────────────────────────────────────────────────────┘
```

### 2. Nueva Orden `/ordenes/nueva` — the screen used most

Three-column layout (40 / 35 / 25 percent):

```
┌── PACIENTE ────────────┬── PRÁCTICAS ────────────────┬── TOTAL ──────┐
│                        │                              │               │
│ DNI [_______________]  │ Código  Práctica       UB    │ Particular    │
│                        │ 660001  Acto bioq.    1.00   │   $1.650,00   │
│ Apellido, Nombre       │ 660024  Hemograma     1.20   │ Obra Social   │
│ Villareal, Zulma       │ 660102  Glucemia      0.50   │   $1.485,00   │
│ F · 42 años            │ ...                          │ A cargo pac.  │
│                        │ [+ agregar práctica ⌘+]      │   $165,00     │
│ Médico                 │                              │               │
│ Dr. Pérez (MP 4521)    │ ☐ Urgencia (+0.5 UB)         │ ────────────  │
│                        │ ☑ Acto bioquímico            │ TOTAL         │
│ Diagnóstico            │                              │   $3.300,00   │
│ [_______________]      │                              │               │
│                        │                              │ [Guardar  ⌘S] │
│ Cobertura              │                              │ [+Imprimir  ⌘⏎]│
│ IAPOS  ▾               │                              │               │
│ Afiliado: 12345/01     │                              │               │
└────────────────────────┴──────────────────────────────┴───────────────┘
```

Keyboard: `Tab` cycles columns. In the practice grid, typing a code or name autocompletes from a dropdown; `Enter` commits the row; `Backspace` on empty row deletes. Paste from Excel populates multiple rows.

### 3. Detalle de Orden `/ordenes/[id]`

Tabs across the top: `Datos · Prácticas · Resultados · Informe PDF · Pagos · Adjuntos · Historial`.

Status banner stays sticky:

```
#00042  ·  Villareal, Zulma  ·  IAPOS  ·  14:30 11/05/2026
[⏳ resultados_cargados]                              [⏵ Emitir informe]
```

### 4. Cargar Resultados `/ordenes/[id]/resultados`

```
┌──────────────────────────────────────────────────────────────────────┐
│ Hemograma                                                            │
│   Glóbulos rojos      [4.85    ] M/µL    (4.0 - 5.4)   ✓ Normal     │
│   Hemoglobina         [14.2    ] g/dL    (12.0 - 16.0) ✓ Normal     │
│   Hematocrito         [42.0    ] %       (36 - 46)     ✓ Normal     │
│   ...                                                                │
│                                                                      │
│ Glucemia                                                             │
│   Valor               [102     ] mg/dL   (70 - 110)    ✓ Normal     │
│   Metodología         [Hexoquinasa______________________]            │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ Observaciones generales (opcional)                            │   │
│  │ [______________________________________________________]      │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  [Guardar borrador  ⌘S]   [Vista previa PDF  ⌘P]   [Emitir  ⌘⏎]    │
└──────────────────────────────────────────────────────────────────────┘
```

Reference ranges are pre-loaded from the `practice.reference_value_template` JSONB and adjusted by patient sex/age.

### 5. Emitir Informe `/ordenes/[id]/informe`

Split view:

```
┌────────────────────────────────┬─────────────────────────────────────┐
│  Resultados editables          │  Preview PDF (react-pdf live render)│
│                                │                                     │
│  [hemograma...]                │  ┌──────────────────────────────┐  │
│  [glucemia...]                 │  │  DINA BULACIO — LABORATORIO  │  │
│  ...                           │  │  Estanislao Zeballos 4541    │  │
│                                │  │  Santa Fe — Tel: 342-...      │  │
│  Firmado por:                  │  ├──────────────────────────────┤  │
│  Dr. Gonzalo Alvarez           │  │  Paciente: VILLAREAL, ZULMA   │  │
│  M.P. Nº 52|2 F4               │  │  ...                          │  │
│                                │  │  Hemograma:                   │  │
│  [Firmar y emitir]             │  │  ...                          │  │
└────────────────────────────────┴─────────────────────────────────────┘
```

After "Firmar y emitir", the order locks. A new tab opens with the signed PDF; the report is also emailed if the patient email exists (V1.1).

### 6. Command Palette `⌘K`

Global. Linear-style.

```
┌─────────────────────────────────────────────────┐
│  🔍  Buscar pacientes, órdenes, comandos…       │
├─────────────────────────────────────────────────┤
│  Pacientes                                       │
│   Villareal, Zulma   DNI 32.122.345              │
│   Villalba, Mario    DNI 28.123.001              │
│  Órdenes                                         │
│   #00042  Villareal, Z.  14:30                   │
│  Acciones rápidas                                │
│   ⌘ N   Nueva orden                              │
│   ⌘ P   Nuevo paciente                           │
│   ⌘ ⇧ U Actualizar valor UB                      │
└─────────────────────────────────────────────────┘
```

Routes navigated via this never trigger a full reload (use Next.js `router.push`).

## Component Map (custom)

| Component | Purpose |
|---|---|
| `<AppShell />` | Sidebar + topbar + content slot |
| `<CommandPalette />` | Global ⌘K UI |
| `<KeyboardShortcut shortcut="⌘K" />` | Reusable kbd visual + handler binding |
| `<NBUGrid />` | Virtualized data grid for order practices |
| `<PatientCombobox />` | Fuzzy patient search with preview pane |
| `<MoneyDisplay value="1650.00" currency="ARS" />` | Locale-aware, tabular-nums, accessible |
| `<MoneyInput />` | Validated numeric input, formats on blur, parses safely |
| `<DateRangePicker />` | Tailwind-styled, locale `es-AR` |
| `<StatusPill status="emitida" />` | Color-coded semantic pill |
| `<ResultInput />` | Numeric or text variant, ref-range aware, flag indicator |
| `<PdfPreview src=... />` | Object/iframe with skeleton |
| `<RoleGate role="bioquimico">…</RoleGate>` | Authz wrapper for UI affordances |
| `<EmptyState />` | Consistent zero-data illustrations (line art only) |
| `<DataTable columns rows />` | Wrapper over TanStack Table with our defaults |

## Accessibility (WCAG 2.1 AA non-negotiable)

- Contrast ≥ 4.5:1 for normal text, ≥ 3:1 for large text and UI components.
- Focus visible always (custom `:focus-visible` ring, not removed).
- All form fields have associated `<label>`; helper text and errors linked via `aria-describedby`.
- All icons inside buttons have either visible text or `aria-label`.
- Live regions (`aria-live="polite"`) for toasts; `assertive` for critical errors.
- Tables use `<th scope>` correctly; grids use `role="grid"` with proper arrow-key navigation.
- Keyboard traps audited in dialogs; ESC always closes.
- Reduced motion preference respected (`@media (prefers-reduced-motion: reduce)`).
- Color is never the sole signaling channel (status pills also have text + icon).

## Performance Targets

| Metric | Target |
|---|---|
| LCP (4G, p75) | < 1.5 s |
| INP (any interaction) | < 200 ms |
| CLS | < 0.10 |
| Initial JS bundle (gzip) | < 200 KB |
| Order list with 500 rows render | < 100 ms |
| NBU grid with 50 lines edits | 60 fps scroll |
| PDF preview generation | < 1.5 s p95 |

Strategies:
- React Server Components by default; client islands only where interactivity demands it.
- Code-split by route; dynamic import for `<PdfPreview />` (heavy).
- Image optimization off the table (no marketing imagery in the app).
- TanStack Virtual for any list ≥ 50 rows.

## Empty / Loading / Error States

Every interactive view declares three states explicitly:

- **Empty**: a line-art icon, one line of guidance, one CTA.
- **Loading**: skeleton matching the final layout (not a generic spinner).
- **Error**: an in-line `<Alert />` with the actual error message and a retry button. Never silent.

## Print Styles

The PDF is the official print artifact, but the dashboard and order detail also have a clean print stylesheet for the rare case the recepcionista hits Ctrl+P. Hides sidebar, expands content, removes interactive elements.

## Internationalization Posture

V1 is `es-AR` only. Copy lives in colocated `*.copy.ts` files (not external translation files yet). If V2 demands a Brazilian or Chilean lab, we extract to `next-intl`.

## Visual Identity Hooks (deferred)

The client has no logo. The app ships with a clean wordmark using Inter SemiBold for the lab name. A future branding pass swaps that out via the `lab_config` row + a small theme overrides file. No re-engineering needed.
