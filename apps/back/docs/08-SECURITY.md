# 08 — Security

> Threat model, authentication, authorization, secrets, compliance, RLS, audit.

## Threat Model (lightweight STRIDE)

| Threat | Vector | Mitigation |
|---|---|---|
| **Spoofing** — impersonating a user | Stolen credentials, phishing | Strong password policy, magic link, optional TOTP (V2), session rotation |
| **Tampering** — modifying data | Direct DB write bypassing app, replay | RLS policies, Server Action authz, audit log on writes |
| **Repudiation** — denying an action | Bioquímico denies signing a report | `pdf_report_signed_by` + `audit_log` with IP + UA, immutable |
| **Information disclosure** — patient data leak | Misconfigured RLS, leaked storage URL, log over-sharing | RLS enforced, signed URLs with TTL, PII scrubbing in Sentry, no PHI in logs |
| **Denial of service** | Open public endpoint flood | Rate limit on auth endpoints, Vercel WAF (V2), no public API in V1 |
| **Elevation of privilege** | Client-side role manipulation | Role lives in `app_metadata` (server-only writable); enforced in RLS |

## Authentication

- **Provider**: Supabase Auth.
- **Methods enabled (V1)**:
  - Email + password (8+ chars, breach check via Supabase config).
  - Magic link (for owner login from home).
- **Methods deferred (V2)**:
  - TOTP (Supabase Auth supports it; we'll enable for `admin` and `bioquimico` roles).
  - WebAuthn / passkeys (long-term).
- **Session**: 7-day rolling JWT; refreshed on activity; revocable via Supabase admin API.
- **Password reset**: email-based; rate-limited.
- **Sign-up**: closed. Admin invites users via `users.invite` action.

## Authorization

Two enforcement layers (defense in depth):

### Layer 1 — Server Action Wrapper

Every mutation goes through `zact()` which reads the user's role from the JWT and rejects unauthorized calls before any DB query.

### Layer 2 — Postgres RLS

Every table has policies. Even if Layer 1 were bypassed (it can't be — Server Actions run in our runtime), the DB would reject the operation.

### RLS Policy Patterns

```sql
-- Read access (all authenticated lab users)
CREATE POLICY "read_authenticated"
  ON public.patient
  FOR SELECT
  TO authenticated
  USING (true);

-- Write access (only recepcion/admin)
CREATE POLICY "write_recepcion_admin"
  ON public.patient
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'app_metadata')::jsonb ->> 'role' IN ('admin', 'recepcion')
  );

-- audit_log: insert allowed for all, select only for admin
CREATE POLICY "audit_select_admin"
  ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() ->> 'app_metadata')::jsonb ->> 'role' = 'admin'
  );

CREATE POLICY "audit_select_self"
  ON public.audit_log
  FOR SELECT
  TO authenticated
  USING (
    actor_id = auth.uid()
  );
```

### Service-Role Use

The `service_role` key bypasses RLS. We use it **only** server-side, **only** for:
- The `users.invite` admin action (calls Supabase Auth admin API).
- One-time NBU catalog import.
- The audit log insertion (we want to allow inserts even when the actor's role would not normally permit it — e.g. logging an unauthorized attempt).

The service role key is never exposed to the client, never logged, never embedded in PDFs or emails.

## Data Classification

| Class | Examples | Handling |
|---|---|---|
| **PII** | Patient DNI, email, phone, address | Stored, RLS-protected, never in logs |
| **PHI** (sensitive health) | Diagnosis, results, methodologies | Stored, RLS-protected, never in logs |
| **Operational** | Order status, totals, NBU catalog | Stored, accessible to all authenticated lab users |
| **Public** | Lab name, address, opening hours | Hardcoded in marketing if a public site exists |

## PII / PHI in Logs

- Sentry `beforeSend` strips known PII keys (`dni`, `email`, `phone`, `value_numeric`, etc.) before transmission.
- Axiom logs use IDs only (`patientId`, `orderId`) — never names or DNIs.
- PostHog event properties contain identifiers and event names, never field values.
- Stack traces with arguments stripped of payloads.

## Secrets

- Never in repo. `.env.example` documents required keys.
- Vercel encrypted env vars (per environment).
- 1Password vault mirror.
- Secret rotation cadence (V1): annual for service keys; immediate on suspected leak.

## Audit Trail

All sensitive actions write to `audit_log`:

| Event | Triggers |
|---|---|
| `auth.login` | Successful login |
| `auth.failed_login` | Failed login (rate-limit signal) |
| `patient.create / update / delete` | Patient mutations |
| `order.create / update / emit / cancel` | Order lifecycle |
| `result.upsert` | Result entry |
| `ub.update` | UB value change |
| `user.invite / update / deactivate` | Identity changes |
| `pdf.signedUrlIssued` | PDF token issued (with TTL recorded) |

Audit log is **append-only** at the application layer; admins can view but not modify.

## Compliance Posture

### Ley 25.326 (Personal Data Protection)

- **Lawful basis**: clinical service execution + consent (signature on prescription / patient form).
- **Right of access**: V1 has no patient portal; access requests handled manually by admin export → email.
- **Right to deletion**: soft delete + cryptographic erasure of attachments. Retention policy: 10 years per Argentine clinical practice norms.
- **Data minimization**: only what's needed for clinical operation is captured.

### Ley 26.529 (Patients' Rights)

- Patients are entitled to their own data on request. Mechanism documented in operations runbook (V1.1).

### Ley 26.281 / 26.279 / 26.369

These dictate certain clinical practices (Chagas, neonatal screening, GBS). Encoded as NBU rules. Not infrastructure concerns but require the practice catalog to be correct.

### Future certifications (V2+)

- ISO 27001 alignment is an aspiration, not a V1 deliverable.
- HIPAA does not apply (Argentine jurisdiction). Reference only.

## Input Validation

- **Zod** on every Server Action input.
- **Postgres constraints** as the second line (NOT NULL, CHECK, FK, partial unique).
- **TypeScript strict** catches contract drift at build.
- No raw SQL with template literals — Drizzle parameterizes everything.

## File Upload Safety

- Storage uploads go through Supabase with `bucket` and `path` controlled server-side.
- Max file size 10 MB per attachment.
- Allowed MIME types whitelisted: `application/pdf`, `image/png`, `image/jpeg`, `image/webp`.
- The client never chooses the storage path — the server constructs it from `orderId / kind / uuid.ext`.
- Anti-virus scan is **not** in V1 (low-risk, internal users). Add ClamAV via webhook in V2 if attack surface grows.

## PDF Token Security

- Signed URLs from Supabase Storage have a 15-minute TTL by default.
- Our own `/api/pdf/[id]` route accepts an HMAC-signed token whose payload is `{ orderId, exp }`, signed with `PDF_SIGNING_SECRET`.
- Tokens cannot be reused once expired; replays simply fail signature check.

## Rate Limiting

- Supabase Auth has built-in rate limits on login/reset (configurable in dashboard).
- Server Actions are protected by an in-memory token bucket per `userId` (e.g. 30 actions / 10 s) — sufficient for a single-lab tenant. Distributed rate limit (Upstash) added in V2 if multi-tenant.

## Browser / Headers

- `Content-Security-Policy` (strict, with nonces for inline styles needed by `react-pdf`).
- `Strict-Transport-Security` (Vercel default).
- `X-Frame-Options: DENY`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

## Incident Response (V1)

1. Owner is alerted via Better Stack.
2. Owner / architect confirms scope: data leak vs availability.
3. If data leak suspected → rotate `SUPABASE_SERVICE_ROLE_KEY`, force token refresh for all users, audit-log review.
4. Customer notification within 72h if PII exposed (Ley 25.326 spirit).
5. Postmortem within 5 business days for any sev-1.

A formal incident response runbook lives in `runbooks/incident.md` (added during implementation phase).

## Security Backlog (V2)

- TOTP for `admin` and `bioquimico` roles.
- Anti-virus scan on uploads.
- Periodic dependency audit gating (Dependabot + `pnpm audit` in CI).
- Penetration test before opening any portal to patients or external partners.
- Data export (right of access) self-service tool.
