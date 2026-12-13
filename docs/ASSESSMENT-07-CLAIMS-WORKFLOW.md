# Assessment 07 — Claims Workflow Engine

## Implementation

InsureCore provides a PostgreSQL-backed claims workflow under:

`/api/v1/claims/workflow`

### Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/` | Policyholder |
| GET | `/` | Policyholder, Claims Officer, Finance Officer, Admin |
| GET | `/:claimNumber` | Authorized roles |
| PATCH | `/:claimNumber/transition` | Claims Officer |
| POST | `/:claimNumber/settlement` | Finance Officer |

### State transitions

- submitted → under_review
- under_review → evidence_required
- evidence_required → under_review
- under_review → approved
- under_review → rejected
- rejected → closed
- approved → settled
- settled → closed is intentionally not exposed as a transition in this version.

### Controls

- Tenant-scoped PostgreSQL queries.
- Authenticated user and role checks.
- Policyholder ownership check for claim intake and reads.
- Transactional state changes.
- `SELECT FOR UPDATE` claim locking.
- Unique settlement per tenant and claim.
- Unique payment reference per tenant.
- PostgreSQL-backed idempotency keys.
- Audit events with actor, request ID, reason and transition metadata.
- Claim approval checks active policy and requested amount against coverage.
- Settlement amount cannot exceed approved amount.

### Settlement limitation

Settlement is a synthetic internal record only. No bank, payment gateway, insurer or external financial transaction is invoked.

### Existing API compatibility

The previous `/api/v1/claims` demo fixture endpoints are retained. The persistent workflow is exposed separately at `/api/v1/claims/workflow`.

### Known limitations

- Evidence upload and document storage are not implemented here.
- No external payment processing.
- No automated fraud model or actuarial decision engine.
- Approval uses the current policy status and coverage amount; it is not a complete legal or contractual claims adjudication.
- The existing claim fixture records are not automatically converted into workflow records.
- Admin has read access but does not receive workflow mutation privileges.

## Idempotency

Mutation requests require an `Idempotency-Key` header. Repeated requests with the same key and payload replay the original response. Reusing a key with a different payload returns HTTP 409.

## Verification

See `evidence/assessment-07-claims-workflow-verification.txt`.
