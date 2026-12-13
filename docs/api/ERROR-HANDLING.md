# API Error Handling

## General principles

- Clients must inspect HTTP status codes.
- Error bodies must not expose stack traces or secret values.
- Request IDs should be retained for support and diagnostics.
- Validation errors should be corrected before retrying.
- Idempotency conflicts require reconciliation rather than blind retries.

## Common HTTP statuses

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid credentials |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict or idempotency conflict |
| 422 | Schema or business-rule validation error |
| 429 | Rate limit exceeded |
| 500 | Unexpected server failure |

## Request identifiers

Where returned by the backend, retain the request ID when reporting failures.

## Idempotency

For supported mutation operations, send the Idempotency-Key header.
Reusing the same key with different request data must be treated as a conflict.

## Security

Never include passwords, bearer tokens, refresh tokens, API keys, or
webhook secrets in diagnostic messages.
