# 01 — Context

> Constraints, assumptions, stakeholders, target users, regulatory environment.

## Business Context

A new clinical bioscience laboratory is opening in Santa Fe, Argentina. The driving stakeholder (Bioq. Gonzalo Alvarez) already operates a separate lab ("Actitud+") and is launching this second location either as a partnership or as a parallel venture. The new lab needs a software system before opening so reception, pricing, result entry, and report issuance can run without paper and Excel.

The Argentine lab industry uses a normative pricing standard called the **Nomenclador Bioquímico Único (NBU)** — a national catalog maintained by the *Confederación Unificada Bioquímica de la República Argentina*. Every clinical test has a code and a number of **Unidades Bioquímicas (UB)**; the actual price is `UB × value_of_UB_for_this_insurer`. The system must implement this engine correctly — it is the core of the business model.

## Geographic & Regulatory

- **Country**: Argentina
- **Province**: Santa Fe
- **Currency**: ARS (Argentine Peso) — note high inflation. UB value updates frequently.
- **Locale**: `es-AR`
- **Timezone**: `America/Argentina/Cordoba` (Santa Fe uses Córdoba time, UTC-3)
- **Date format**: `DD/MM/YYYY` (visible to users); ISO 8601 internally
- **Decimal separator**: comma (`1.650,00`) in display; period internally
- **Phone format**: `+54 9 342 ...` (Santa Fe area code 342)

## Regulatory & Legal Constraints

| Norm | Relevance |
|---|---|
| **Ley 25.326** (Personal Data Protection) | Patients' health data is sensitive — requires lawful basis, access logs, deletion rights. |
| **Ley 26.529** (Patients' Rights) | Patients have right to access their own medical info. Affects future patient portal. |
| **Ley 26.281** (Chagas) | Requires two confirmatory methods for Chagas testing. Encoded as NBU rules. |
| **Ley 26.279** (Neonatal Screening) | Mandatory tests for newborns. Edge case for V1 but encoded in NBU catalog. |
| **Ley 26.369** (Group B Streptococcus) | Mandatory in pregnancies >35 weeks. Encoded in NBU catalog. |
| **NBU normative** | Defines code structure, UB value calculation, special acts, urgency surcharges. See `04-DATA-MODEL.md` and `10-MEMORY.md`. |

## User Personas

### P1 — Recepcionista (primary user)
- **Volume**: 80% of system interaction.
- **Goals**: Take an order fast, calculate price, take payment or generate insurance claim, print receipt and order slip.
- **Pain in current systems**: Too many clicks, slow autocomplete, can't see total until last step.
- **Tech literacy**: Medium. Uses Windows + Chrome daily. Expects keyboard-friendly tools.
- **Key UX requirement**: Order entry screen must be operable with keyboard only.

### P2 — Bioquímico (operator)
- **Volume**: 15% of system interaction.
- **Goals**: Enter results for processed samples, generate the signed PDF report.
- **Pain in current systems**: Result entry forms don't show reference values; can't preview PDF until generation.
- **Tech literacy**: Medium-high.
- **Key UX requirement**: Reference ranges visible inline; PDF preview side-by-side with input.

### P3 — Admin / Owner
- **Volume**: 5% of system interaction.
- **Goals**: See revenue, manage UB values per insurer, audit orders, export data.
- **Tech literacy**: High (this is the client himself).
- **Key UX requirement**: Dashboard with daily/weekly/monthly KPIs. CSV export.

## Operating Environment

| Aspect | Assumption / Constraint |
|---|---|
| Concurrent users | 1–2 (small lab, V1) |
| Browser | Chrome / Edge on Windows 10/11 (primary). Safari macOS supported. |
| Devices | Desktop (24"+ monitors). Tablet usable but not optimized in V1. |
| Internet | Stable broadband expected at the lab. No offline mode in V1. |
| Printer | Network thermal printer (receipts) + standard A4 inkjet/laser (PDF reports). |
| Backup | Daily Supabase managed backup + weekly off-site dump (see `07-INFRASTRUCTURE.md`). |

## Volume Estimates (Year 1)

| Metric | Conservative | Realistic | Growth (Y2) |
|---|---|---|---|
| Orders / day | 10 | 30 | 60 |
| Practices / order (avg) | 4 | 6 | 6 |
| Patients in DB by Y1 end | 1,500 | 5,000 | 12,000 |
| PDFs generated / month | 300 | 900 | 1,800 |
| Storage growth (PDFs + adjuntos) | 50 MB/mo | 150 MB/mo | 300 MB/mo |

All well within Supabase free tier through Y1; consider Supabase Pro at Y2 for backups and storage headroom.

## Cultural / Communication Norms

- Internal communication: Spanish (rioplatense).
- Technical terms remain in English (deploy, schema, endpoint, etc.).
- All documentation in this folder: English. UI labels: Spanish.
- Voice for end-user copy: professional but conversational. No "Estimado Sr./Sra.". Tutear is acceptable.

## Known Assumptions (to validate)

1. The new lab operates under a registered legal entity with a unique CUIT and matrícula. Need name + CUIT + address to seed `lab_config`.
2. Single physical location in V1.
3. The recepcionista and bioquímico are the same people on most days (small lab); RBAC still enforced.
4. Internet at the lab is stable enough to make web (vs desktop) viable. Confirmed by client.
5. The client will provide a high-resolution scan of the signing professional's stamp/signature for PDF embedding.
6. The client will validate the parsed NBU catalog before go-live (sample of 30 codes vs the official PDF).
