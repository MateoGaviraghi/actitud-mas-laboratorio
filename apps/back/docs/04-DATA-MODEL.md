# 04 — Data Model

> Entities, attributes, relationships, indexes, and the NBU pricing engine schema.

## ERD (textual)

```
lab_config ──────────────── (singleton row, V1)
   │
   │
   └──< user (1:N) ───────────────────────────┐
                                              │
patient ──┐                                   │
          │                                   │
insurer ──┼──< order >── practice (NBU) ──┐   │
          │      │                        │   │
          │      ├──< order_practice >────┘   │
          │      │                            │
          │      ├──< result                  │
          │      ├──< payment                 │
          │      ├──< attachment              │
          │      └──< pdf_report ─< audit_log─┘
          │
referring_doctor ─┐
                  └── (referenced by order)

ub_value (per insurer, time-ranged) ─< (used by pricing engine)

practice_modifier (urgency, domicile, etc.) ─< order_modifier
```

## Conventions

- Primary keys: `bigserial id` everywhere (no UUIDs in V1 — simpler, faster joins; switch to ULIDs if ever needed in V2).
- Timestamps: `created_at`, `updated_at` (always with timezone, defaulted via Postgres `now()`).
- Soft delete: `deleted_at nullable` on entities that retain audit history (patients, orders). Hard delete for ephemera.
- Money: `numeric(12, 2)` for any amount field. **Never** `real` / `double precision`.
- Strings: `text` (never `varchar(n)` unless there's a domain constraint).
- Enums: native Postgres `ENUM` types for fixed small sets; lookup tables for evolving sets.

---

## Tables

### `lab_config` (singleton in V1)

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | always `1` in V1 |
| legal_name | text NOT NULL | "DINA BULACIO — LABORATORIO" (TBC, see GAP-01) |
| cuit | text NOT NULL | 11 digits, validated format |
| street_address | text NOT NULL | |
| city | text NOT NULL DEFAULT 'Santa Fe' | |
| province | text NOT NULL DEFAULT 'Santa Fe' | |
| phone | text | |
| email | text | |
| signing_professional_name | text NOT NULL | shown in PDF footer |
| signing_professional_mp | text NOT NULL | "M.P. Nº ...." |
| signing_signature_path | text | Supabase Storage path to image (PNG) |
| created_at, updated_at | timestamptz | |

### `user`

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | mirrors `auth.users.id` |
| email | text UNIQUE NOT NULL | |
| display_name | text | |
| role | enum (`admin`, `recepcion`, `bioquimico`) | source of authorization |
| matricula | text | only for `bioquimico` |
| active | boolean NOT NULL DEFAULT true | |
| created_at | timestamptz | |

Synced from `auth.users` via a Supabase trigger.

### `patient`

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| dni | text NOT NULL | indexed unique (modulo deletion) |
| first_name | text NOT NULL | |
| last_name | text NOT NULL | |
| sex | enum (`F`, `M`, `X`) | |
| birth_date | date NOT NULL | |
| phone | text | |
| email | text | |
| street_address | text | |
| city | text | |
| notes | text | clinical/general |
| created_by | uuid FK user.id | |
| created_at, updated_at, deleted_at | timestamptz | |

Indexes:
- `idx_patient_dni` UNIQUE WHERE `deleted_at IS NULL`
- `idx_patient_lastname_trgm` (pg_trgm) for fuzzy search
- `idx_patient_email`

### `insurer` (Obra Social / Prepaga)

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| code | text UNIQUE | e.g. "IAPOS" |
| name | text NOT NULL | "Instituto Autárquico Provincial de Obra Social" |
| requires_authorization | boolean DEFAULT true | |
| active | boolean DEFAULT true | |
| created_at, updated_at | timestamptz | |

Seed: IAPOS, OSDE, Swiss Medical, PAMI, Galeno, Medifé, Sancor Salud, Particular (id=0 special). Confirm full list with client.

### `ub_value`

> Critical for the NBU engine. Time-ranged value of the Unidad Bioquímica per insurer.

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| insurer_id | bigint FK insurer.id | |
| valid_from | date NOT NULL | |
| valid_to | date NULL | NULL = currently valid |
| value | numeric(12, 2) NOT NULL | e.g. `1650.00` |
| notes | text | "Updated per acta 03/2026" |
| created_by | uuid FK user.id | |
| created_at | timestamptz | |

Constraint: per `insurer_id`, only one row with `valid_to IS NULL` at a time. Enforced via partial unique index.

Pricing query: `WHERE insurer_id = ? AND valid_from <= order_date AND (valid_to IS NULL OR valid_to > order_date)`.

### `practice` (NBU catalog entry)

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| nbu_code | text UNIQUE NOT NULL | 6-digit code, e.g. "660001" |
| name | text NOT NULL | |
| short_name | text | for grid display |
| category | text | "PMO", "PE" (Programa Médico Obligatorio, Práctica Especial) |
| section | text | "Hematología", "Química Clínica", … |
| units | numeric(8, 2) NOT NULL | UB count |
| requires_authorization | boolean DEFAULT false | |
| reference_value_template | jsonb | per-sex / per-age ranges + units (e.g. mg/dL) |
| is_special_act | boolean DEFAULT false | TRUE for 660001, 661200, 662001, 662002, 662003 |
| active | boolean DEFAULT true | |
| created_at, updated_at | timestamptz | |

Indexes:
- `idx_practice_nbucode` UNIQUE
- `idx_practice_name_trgm` for typeahead
- `idx_practice_active_section` (active, section)

### `order` (Orden / Protocolo)

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| protocol_number | bigint UNIQUE NOT NULL | from sequence `seq_protocol`. Display zero-padded to 5 digits |
| patient_id | bigint FK patient.id NOT NULL | |
| insurer_id | bigint FK insurer.id NOT NULL | particular = `id=0` |
| insurance_affiliate_number | text | required if insurer != particular |
| referring_doctor_name | text | free-text V1; FK to `referring_doctor` in V2 |
| referring_doctor_mp | text | |
| diagnosis | text | as written by the requesting professional |
| origin | enum (`ambulatorio`, `internacion`, `urgencia`) | |
| order_date | timestamptz NOT NULL DEFAULT now() | |
| status | enum (`borrador`, `confirmada`, `en_proceso`, `resultados_cargados`, `emitida`, `entregada`, `anulada`) | |
| is_urgent | boolean DEFAULT false | triggers urgency surcharge code 661200 |
| notes | text | |
| total_particular | numeric(12, 2) NOT NULL DEFAULT 0 | denormalized for fast list view |
| total_insurer | numeric(12, 2) NOT NULL DEFAULT 0 | denormalized |
| total_patient_copay | numeric(12, 2) NOT NULL DEFAULT 0 | denormalized |
| ub_value_used | numeric(12, 2) NOT NULL | snapshot of UB at order time |
| pdf_report_path | text | Supabase Storage path |
| pdf_report_issued_at | timestamptz | set on signing |
| pdf_report_signed_by | uuid FK user.id | bioquimico that signed |
| created_by | uuid FK user.id | |
| created_at, updated_at | timestamptz | |

Indexes:
- `idx_order_protocol` UNIQUE
- `idx_order_patient_date` (patient_id, order_date DESC)
- `idx_order_status_date` (status, order_date DESC)

Hard rule: once `status='emitida'`, edits to practices/results are blocked; corrections require an `anulacion` + new order with reference link.

### `order_practice` (line item)

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| order_id | bigint FK order.id NOT NULL | ON DELETE CASCADE |
| practice_id | bigint FK practice.id NOT NULL | |
| nbu_code_snapshot | text NOT NULL | snapshot of code at order time |
| name_snapshot | text NOT NULL | snapshot of name at order time |
| units_snapshot | numeric(8, 2) NOT NULL | UB count at order time |
| ub_value_snapshot | numeric(12, 2) NOT NULL | UB value at order time |
| price_particular | numeric(12, 2) NOT NULL | units * ub_value_at_particular |
| price_insurer | numeric(12, 2) NOT NULL | units * ub_value_at_insurer |
| patient_copay | numeric(12, 2) NOT NULL DEFAULT 0 | residual the patient pays even with insurance |
| authorization_status | enum (`no_aplica`, `pendiente`, `autorizada`, `rechazada`) | |
| authorization_code | text | code provided by insurer if applicable |
| include_in_report | boolean DEFAULT true | |
| sort_order | int | display order |
| created_at | timestamptz | |

Snapshot fields exist because NBU codes/values change over time but historical orders must remain reproducible.

### `result`

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| order_practice_id | bigint FK order_practice.id UNIQUE NOT NULL | |
| value_numeric | numeric(20, 6) | for numeric results |
| value_text | text | for qualitative results (e.g. "Negativo", "Positivo +") |
| unit | text | e.g. "mg/dL" |
| reference_range_low | numeric(20, 6) | |
| reference_range_high | numeric(20, 6) | |
| flag | enum (`normal`, `low`, `high`, `critical_low`, `critical_high`) | computed or manual override |
| methodology | text | "ELISA", "PCR", etc. |
| notes | text | observations |
| entered_by | uuid FK user.id NOT NULL | |
| entered_at | timestamptz NOT NULL DEFAULT now() | |
| reviewed_by | uuid FK user.id | dual-control optional |
| reviewed_at | timestamptz | |

### `payment`

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| order_id | bigint FK order.id NOT NULL | |
| method | enum (`efectivo`, `debito`, `credito`, `transferencia`, `mp`, `cuenta_corriente`) | |
| amount | numeric(12, 2) NOT NULL | |
| reference | text | last 4 of card, MP id, etc. |
| created_by | uuid FK user.id NOT NULL | |
| created_at | timestamptz | |

### `attachment`

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| order_id | bigint FK order.id NOT NULL | |
| kind | enum (`prescripcion`, `autorizacion`, `dni`, `otros`) | |
| storage_path | text NOT NULL | |
| mime_type | text NOT NULL | |
| size_bytes | bigint NOT NULL | |
| uploaded_by | uuid FK user.id NOT NULL | |
| uploaded_at | timestamptz | |

### `audit_log`

| Column | Type | Notes |
|---|---|---|
| id | bigserial PK | |
| actor_id | uuid FK user.id | nullable for system actions |
| action | text NOT NULL | "order.create", "order.emit", "ub.update", … |
| entity | text NOT NULL | "order", "patient", … |
| entity_id | text NOT NULL | stringified id |
| before | jsonb | optional snapshot |
| after | jsonb | optional snapshot |
| ip | inet | from request |
| user_agent | text | |
| created_at | timestamptz NOT NULL DEFAULT now() | |

Append-only. No updates, no deletes. Backed by RLS policy that forbids non-admin reads except your own actions.

---

## NBU Pricing Engine — Algorithm

Given an order draft with `insurer_id`, `is_urgent`, `practice_lines[]`:

1. Look up `ub_value` for `insurer_id` valid at `order_date` → `ub_insurer`.
2. Look up `ub_value` for `insurer_id = 0` (particular) → `ub_particular`.
3. For each practice line:
   - `price_particular = units * ub_particular`
   - `price_insurer = units * ub_insurer`
   - `patient_copay = compute_copay(insurer, practice, price_insurer)` (rules table in `lib/domain/pricing/copay.ts`)
4. Add **Acto Bioquímico** (`660001`, 1.00 UB) once per order, unconditionally.
5. If `is_urgent`, add **Urgencia** (`661200`, 0.50 UB) once.
6. If any practice has `is_special_act=true` and is a sobrecarga/inhibición/estímulo, add **ABC** (`662001`).
7. If insurer requires audit validation, add **Acto Bioquímico Administrativo** (`662002` or `662003`).
8. Sum `total_particular`, `total_insurer`, `total_patient_copay`.

All computations use `decimal.js` with 2-decimal rounding mode `ROUND_HALF_UP`.

## Sequences

```sql
CREATE SEQUENCE seq_protocol START 1 INCREMENT 1 OWNED BY "order".protocol_number;
```

Display format: `00001`, `00002`, … — zero-padded to 5 digits in UI, but stored as native integer.

## Indexing Strategy

- Hot paths: `order` list by status+date, patient search by DNI/lastname, practice typeahead by code/name.
- pg_trgm on `patient.last_name` and `practice.name`.
- Composite indexes on FK+date pairs to avoid sort-on-disk.

## Storage Buckets (Supabase Storage)

| Bucket | Purpose | Access |
|---|---|---|
| `reports` | Generated PDF reports | private — signed URL only |
| `attachments` | Order attachments (prescriptions, auth screenshots) | private |
| `lab-assets` | Lab logo, signature image | private (signed URL embedded in PDF) |

Naming convention: `reports/{labId}/{year}/{orderId}.pdf`. Year folder keeps directory listings tractable.

## RLS Policies (summary — full in `08-SECURITY.md`)

- All tables: authenticated users only.
- `patient`, `order`, `result`, etc.: filtered by `lab_id` (currently a constant of 1; ready for multi-tenant in V2).
- `audit_log`: select-only for admin role; non-admins see only their own actions.
- `ub_value`: select for all roles, insert/update for admin only.
