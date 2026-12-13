# Assessment 12 - Claims and Policy Testing

## Objective

Perform repeatable automated regression and integration testing for
the InsureCore insurance platform.

## Application components

- Next.js frontend
- Express backend
- PostgreSQL database
- Python premium eligibility engine
- Python claims analytics service

## Test layers

### Frontend
- Existing Node.js automated tests
- Production build verification
- Coverage reporting where supported

### Backend
- Existing Node.js automated tests
- Authentication and authorization regression
- Claims workflow regression
- Settlement integrity
- API validation
- Database verification
- Dependency security audit

### Premium engine
- Existing pytest suite
- Premium calculation validation
- Policy eligibility validation
- Claim eligibility validation

### Claims analytics
- Existing pytest suite
- Claims summary
- Status breakdown
- Monthly trends
- Severity analysis
- Product analysis

## Critical data-integrity requirements

1. Claims must reference eligible policies.
2. Claim event dates must satisfy policy effective dates.
3. Excluded events must not pass eligibility checks.
4. Requested claims must not exceed available coverage.
5. Duplicate idempotency requests must not create duplicate records.
6. Settlement must be persistent.
7. A settled claim must not be settled twice.
8. Workflow transitions must follow defined state rules.
9. Important transitions must generate audit records.
10. Unauthorized users must not perform restricted operations.

## Test execution commands

Frontend:
    npm test -- --experimental-test-coverage

Frontend build:
    npm run build

Backend:
    npm test -- --experimental-test-coverage

Database:
    npm run db:verify

Security:
    npm audit --omit=dev --audit-level=high

Premium engine:
    python -m pytest -q

Claims analytics:
    python -m pytest -q

## Evidence

Individual command outputs are stored in evidence/assessment-12.

## Limitations

The test matrix describes intended verification areas. Only checks
actually executed and recorded in the evidence directory count as
verified.

Synthetic payment adapters do not transfer money.

Document integration stores metadata rather than document binaries.

Local execution does not prove hosted GitHub Actions success.

This assessment does not certify regulatory compliance or production
insurance readiness.
