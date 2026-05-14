# 00 — Overview

> Vision, scope, and success criteria for the new clinical bioscience lab management web app.

## Project Name (working)

**Lab Bioquímico** — internal codename until the client confirms branding.

## One-Line Pitch

A web-based lab management system for a new clinical bioscience laboratory in Santa Fe, Argentina, with NBU-based pricing, IAPOS and private workflows, and signed PDF result reports — designed for fast go-live and minimal operational friction.

## Why This Exists

The client (a practicing bioquímico already running a separate lab) is opening a new clinical lab. The existing system at the original lab cannot be extended cheaply, and off-the-shelf options are either too generic (no NBU engine) or too heavy (LIS-grade software with HL7 modules the new lab does not need yet).

The client explicitly framed this as **"salir del paso"** — needs to be operational quickly, not feature-perfect. The goal of this engagement is to ship a polished MVP that lets the new lab open its doors without operational chaos, and that scales to a fuller LIS in V2.

## Goals

1. **Operational readiness** — recepción can take orders, calculate prices, and issue receipts from day one.
2. **NBU-correct pricing** — multiplication by Unidad Bioquímica value, with insurance vs private differentiation, urgency and special-act codes, and authorization tracking.
3. **Professional PDF results** — signed by the responsible bioquímico, A4 layout, standardized header, downloadable and printable.
4. **Fast iteration** — Vercel preview deploys per branch, schema migrations versioned, low-friction feedback loop with the client.
5. **Sales-ready first demo** — a working environment with seeded data the client can show to partners and patients within 3 weeks.

## Non-Goals (V1)

- ❌ AFIP electronic invoicing (deferred to V2 — client uses external billing for now).
- ❌ HL7 / LIS integration with analyzers (deferred to V2 — manual result entry in MVP).
- ❌ Patient portal / self-service result download (deferred to V2).
- ❌ WhatsApp result delivery automation (deferred to V2).
- ❌ Mobile native app (web is responsive enough for desktop ops).
- ❌ Multi-tenant SaaS (single lab tenant in V1; tenancy primitives present but not exposed).
- ❌ Custom branding system / logo upload UI (the client has no logo yet — header is hardcoded to confirmed legal entity).

## Success Criteria

| Dimension | Target |
|---|---|
| Time to first usable demo | ≤ 3 weeks |
| Time to operational go-live | ≤ 6 weeks |
| Orders processed in first month | 100+ |
| PDF generation latency | < 2s p95 |
| LCP on order-entry screen | < 1.5s p75 on 4G |
| Total monthly infra cost (year 1) | < USD 30/mo |
| Critical incident count (first 90 days) | 0 |

## Stakeholders

| Role | Person | Notes |
|---|---|---|
| Client / Owner | Bioq. Gonzalo Alvarez | Already runs "Actitud+ Laboratorio". Driver of this engagement. |
| Co-titular (TBC) | Bioq. Dina Bulacio | Likely co-titular or signing professional at new lab. Pending confirmation — see GAP-01. |
| Architect | (this document set) | Designs system, writes specs. Does not write source code. |
| Builder | TBD | Will execute against these docs (AI agent or developer team). |
| End users | Recepcionista, Bioquímico, Admin | Internal lab staff. 1–2 concurrent users expected. |

## Out-of-Scope Boundaries

This system **does not** replace or interface with:
- The existing "Actitud+" lab software (separate tenant).
- Any external accounting / ERP (client manages invoicing outside).
- Patient health records beyond what's necessary for the order and its result.

## Open Risks (flagged at kickoff)

1. **Legal titularity of the new lab is unresolved.** See GAP-01 in `10-MEMORY.md`. The PDF header and digital signature line depend on this answer.
2. **NBU catalog parsing** must produce clean data; manual fallback exists but slows initial load.
3. **Client may pivot scope mid-build** (request AFIP or HL7 after seeing the demo). Roadmap (`11-ROADMAP.md`) reserves explicit V2 phases for these to keep MVP focused.
