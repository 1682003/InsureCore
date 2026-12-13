# Assessment 02 — Insurance Backend APIs

## Status

Backend API foundation implemented. Verification is based on the automated
test and syntax-check results recorded after implementation.

## Technology

- Node.js
- Express 5
- Zod request validation
- Helmet security headers
- CORS origin allowlist
- Node.js test runner
- Supertest API testing

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | / | Service information |
| GET | /api/v1 | API metadata |
| GET | /api/v1/health/live | Liveness |
| GET | /api/v1/health/ready | Readiness |
| GET | /api/v1/products | Product catalogue |
| GET | /api/v1/products/:code | Product details |
| GET | /api/v1/policies | Paginated policy list |
| GET | /api/v1/policies/:policyNumber | Policy details |
| GET | /api/v1/claims | Paginated claim list |
| GET | /api/v1/claims/:claimNumber | Claim details |
| POST | /api/v1/quotes | Validate quote request |

## Implemented engineering controls

- Versioned REST API prefix.
- Request ID propagation.
- Centralized error response format.
- Server-side request validation.
- JSON request body size limit.
- Pagination validation.
- Helmet security headers.
- CORS origin allowlist.
- Graceful HTTP server shutdown.
- Automated API tests.

## Important limitations

This assessment uses synthetic in-memory fixtures.

The quote endpoint validates and acknowledges a quote request but does not
calculate premiums or persist the request.

PostgreSQL, Redis, authentication, authorization, claims state transitions,
policy issuance, payment processing and document storage are not implemented
in this assessment.

Readiness currently reports database and Redis as not configured. It does
not claim that these dependencies have been verified.

No real customer, policyholder or financial data should be used.