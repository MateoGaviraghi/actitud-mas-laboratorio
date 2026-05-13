# 05 — API Contracts

> Server Actions, route handlers, payload shapes, error semantics. Internal API: there is no public REST in V1.

## Style

Next.js Server Actions are the default mutation surface. Route handlers (`app/api/.../route.ts`) only exist for:
- Streaming PDFs (binary response).
- Webhooks (Resend delivery events).
- Health probes (`/api/healthz`).

All inputs validated with **Zod** schemas. All outputs typed via inferred return types. No `any`.

## Result Envelope

Every Server Action returns a discriminated union:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: AppError };

type AppError = {
  code: 'unauthorized' | 'forbidden' | 'validation' | 'not_found' | 'conflict' | 'internal';
  message: string;             // human-friendly, in Spanish (rioplatense)
  fieldErrors?: Record<string, string>;  // populated when code='validation'
};
```

The client wraps this in a thin helper that pipes errors into `<Sonner />` toasts and field-level form messages.

## Authorization Matrix

| Action | admin | recepcion | bioquimico |
|---|---|---|---|
| Create / edit patient | ✅ | ✅ | ✅ (read-only edit) |
| Create / edit order | ✅ | ✅ | ❌ |
| Edit results | ✅ | ❌ | ✅ |
| Emit PDF report | ✅ | ❌ | ✅ |
| Cancel order (post-emission) | ✅ | ❌ | ❌ |
| Update UB value | ✅ | ❌ | ❌ |
| Manage users | ✅ | ❌ | ❌ |
| View dashboards | ✅ | ✅ (limited) | ✅ (limited) |
| Export reports | ✅ | ❌ | ❌ |

Enforced in both Server Action wrappers and RLS policies (defense in depth).

---

## Server Actions

### Patients

#### `patients.search`

```ts
input: {
  query: string;        // matches DNI exact or trigram match on last_name
  limit?: number;       // default 20, max 50
}
output: Patient[]
errors: validation
```

#### `patients.create`

```ts
input: {
  dni: string;          // 7–8 digits
  first_name: string;
  last_name: string;
  sex: 'F' | 'M' | 'X';
  birth_date: string;   // ISO date
  phone?: string;
  email?: string;
  street_address?: string;
  city?: string;
  notes?: string;
}
output: Patient
errors: validation | conflict (dni already exists)
```

#### `patients.update` — same shape, by id.

---

### Orders

#### `orders.createDraft`

```ts
input: {
  patient_id: number;
  insurer_id: number;
  insurance_affiliate_number?: string;  // required if insurer_id != 0
  referring_doctor_name?: string;
  referring_doctor_mp?: string;
  diagnosis?: string;
  origin: 'ambulatorio' | 'internacion' | 'urgencia';
  is_urgent: boolean;
  notes?: string;
}
output: { id: number; protocol_number: number }
errors: validation | not_found (patient/insurer)
```

#### `orders.addPractices`

```ts
input: {
  order_id: number;
  lines: Array<{
    practice_id: number;
    sort_order?: number;
  }>;
}
output: {
  totals: { particular: string; insurer: string; copay: string };
  lines: OrderPracticeRow[];
}
errors: validation | not_found | conflict (order already emitted)
```

Side effect: recomputes totals on `order` row and persists snapshot fields on `order_practice`.

#### `orders.updatePractice`

```ts
input: {
  order_practice_id: number;
  authorization_status?: 'no_aplica' | 'pendiente' | 'autorizada' | 'rechazada';
  authorization_code?: string;
  include_in_report?: boolean;
}
output: OrderPracticeRow
errors: validation | not_found | conflict
```

#### `orders.removePractice`

```ts
input: { order_practice_id: number; }
output: { totals: OrderTotals; }
errors: not_found | conflict (order emitted)
```

#### `orders.confirm`

Moves status from `borrador` → `confirmada`. Locks line edits except for results and authorization status updates.

```ts
input: { order_id: number; }
output: Order
errors: not_found | conflict (already confirmed)
```

#### `orders.list`

```ts
input: {
  status?: OrderStatus[];
  patient_id?: number;
  date_from?: string; date_to?: string;
  search?: string;        // matches protocol or patient name
  cursor?: string;        // keyset pagination
  limit?: number;         // default 50
}
output: { items: OrderListRow[]; nextCursor: string | null; }
```

Returns denormalized fields for list rendering — no N+1.

---

### Results

#### `results.upsert`

```ts
input: {
  order_practice_id: number;
  value_numeric?: number | null;
  value_text?: string | null;
  unit?: string;
  reference_range_low?: number | null;
  reference_range_high?: number | null;
  methodology?: string;
  notes?: string;
}
output: Result
errors: validation | not_found | conflict (order emitted)
```

`flag` is auto-computed from numeric value vs reference range; can be overridden manually.

#### `results.bulkUpsert`

Same as above but takes an array; one transaction.

---

### Reports

#### `reports.preview`

```ts
input: { order_id: number; }
output: { pdfBase64: string; }      // for client-side preview only
errors: not_found
```

Returns a draft PDF without persisting it. Used by the side-by-side editor.

#### `reports.emit`

```ts
input: { order_id: number; }
output: {
  pdf_path: string;
  signed_url: string;     // 15 minute TTL
  emitted_at: string;
}
errors: forbidden (not bioquimico/admin) | not_found | conflict (already emitted or missing results)
```

Side effects:
- Renders final PDF with bioquimico's name + matricula + signature image.
- Uploads to `reports` bucket.
- Sets `order.status='emitida'`, `pdf_report_path`, `pdf_report_issued_at`, `pdf_report_signed_by`.
- Inserts `audit_log` row.

#### `reports.signedUrl`

```ts
input: { order_id: number; ttl_seconds?: number }   // default 900, max 86400
output: { url: string; expires_at: string; }
errors: not_found | forbidden
```

---

### Practices (NBU catalog)

#### `practices.search`

```ts
input: { query: string; limit?: number; section?: string; }
output: PracticeRow[]
```

Fast typeahead. Hits a pre-warmed cache (1-hour TTL).

#### `practices.import` (admin only)

```ts
input: { source: 'nbu-2024' | 'nbu-2023' | 'nbu-2016-actualizado'; dryRun: boolean; }
output: { added: number; updated: number; conflicts: ConflictRow[]; }
errors: forbidden | validation
```

Bulk import from a pre-parsed JSON of the NBU PDFs. Idempotent.

---

### UB Values (admin only)

#### `ub.list`

```ts
input: { insurer_id?: number; only_current?: boolean; }
output: UbValueRow[]
```

#### `ub.setValue`

```ts
input: {
  insurer_id: number;
  value: string;          // decimal as string
  valid_from: string;     // ISO date
  notes?: string;
}
output: UbValueRow
```

Closes the previous open range (sets `valid_to = valid_from`) and inserts new row.

---

### Admin

#### `users.invite` / `users.update` / `users.deactivate`
Standard admin operations. Wraps Supabase Auth admin API.

#### `lab.updateConfig`
Updates singleton `lab_config` row. Admin only.

---

## Route Handlers

### `GET /api/pdf/[orderId]?token=…`

Streams the PDF report as `application/pdf`. The `token` is short-lived (15 min), HMAC-signed, and verified server-side. Used in the iframe preview and direct download.

### `POST /api/webhooks/resend`

Resend delivery / bounce / complaint webhook. Signature verified via HMAC. Updates `email_send.status` for the relevant order.

### `GET /api/healthz`

Returns `{ ok: true, db: 'up', time: '…' }`. Hit by Better Stack every minute.

---

## Type Safety End-to-End

- Drizzle schema → inferred TS types.
- Zod schema → inferred TS types.
- Zod schema is the *single source of truth* for Server Action inputs.
- A small helper `zact()` wraps a Server Action with input validation + auth check + error envelope:

```ts
// shape (declarative; lives in lib/server-action.ts)
zact({
  schema: orderCreateSchema,
  authorize: ['admin', 'recepcion'],
  handler: async (input, ctx) => { ... },
})
```

## Pagination & Filtering

- Lists use **keyset pagination** (cursor = base64 of `(created_at, id)`), not offset, to remain consistent under writes.
- Filters are reflected in the URL via `nuqs` so back/forward and link sharing work correctly.

## Error Semantics

- `validation` errors include `fieldErrors` so the form can highlight individual inputs.
- `conflict` errors include a `reason` string (e.g. `'order_already_emitted'`) for client branching.
- `internal` errors are logged to Sentry with a request id; the client message is generic.

## Versioning

V1 has no public API. If V2 introduces a patient portal or partner API, we'll version with `/api/v1/...` and freeze the contract there. Internal Server Actions remain unversioned because client and server ship together.
