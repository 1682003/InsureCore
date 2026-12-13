# Assessment 08 — Insurance Integrations

## Implemented components

- Synthetic payment gateway adapter.
- Synthetic email/SMS notification adapter.
- Document metadata storage adapter.
- HMAC-SHA256 signed inbound webhook verification.
- Timestamp freshness validation.
- PostgreSQL integration event persistence.
- Outbound idempotency keys.
- Tenant-scoped integration event history.
- Failed event retry queue state.
- Role-protected integration endpoints.

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/integrations/status` | Admin, underwriter, finance |
| POST | `/api/v1/integrations/payments` | Finance, admin |
| POST | `/api/v1/integrations/notifications` | Admin, claims, finance, agent |
| POST | `/api/v1/integrations/documents` | Authenticated permitted roles |
| GET | `/api/v1/integrations/documents` | Authenticated permitted roles |
| GET | `/api/v1/integrations/events` | Admin, underwriter, claims, finance |
| POST | `/api/v1/integrations/events/:eventId/retry` | Finance, admin |
| POST | `/api/v1/integrations/webhooks/:provider` | HMAC signature |

## Idempotency

Outbound operations require `Idempotency-Key`.

Reusing the same key and payload returns the stored result.
Reusing the same key with a different payload returns HTTP 409.

Inbound webhook deliveries use the provider event ID as the idempotency key.

## Webhook signing

Configure `INSURECORE_WEBHOOK_SECRET` with a secret of at least 32 characters.

The signature is:

`sha256=HMAC_SHA256(secret, timestamp + "." + JSON.stringify(payload))`

Headers:

- `X-Webhook-Timestamp`
- `X-Webhook-Signature`

Timestamps outside the five-minute acceptance window are rejected.

The sender must sign the exact compact JSON representation received by the application. This implementation uses the parsed JSON body and `JSON.stringify`, not byte-preserving raw-body verification.

## Retry limitations

Failed outbound operations are recorded with retry metadata.
The retry endpoint queues a failed event and increments its attempt counter.

No background worker or automatic external delivery is implemented in this assessment.

## Explicit limitations

- Payments are simulated. No financial transaction occurs.
- Email and SMS are simulated. No message is delivered.
- Documents store metadata only. No binary file is uploaded.
- No external insurer or payment provider is connected.
- Webhook events are recorded; no provider-specific business settlement is automatically executed.
- The webhook secret is shared configuration, not a tenant-specific key-management system.
- Synthetic integrations are educational examples, not production financial infrastructure.