# Assessment 06 — Claims Analytics

## Implemented

- FastAPI claims analytics service.
- Strict Pydantic request validation.
- API-key authentication.
- Summary metrics and financial aggregates.
- Claim status distribution.
- Monthly trend.
- Severity distribution.
- Product-level aggregation.
- Decimal arithmetic for monetary aggregation.
- Unit and API tests.
- Local benchmark.

## Security

Analytics endpoints require an internal service API key. Health remains public for orchestration checks. No customer credentials or personal customer fields are accepted in analytics records.

## Business limitations

The service provides descriptive analytics only. It does not approve, reject, settle or pay claims. It does not make fraud determinations. Input is synthetic and supplied by the caller. No production database integration is claimed.

## Verification

Results are recorded in the generated evidence file after execution.
