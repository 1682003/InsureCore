# InsureCore Claims Analytics Service

Assessment 06 — FastAPI claims analytics microservice.

## Features

- Claims summary and financial aggregates.
- Status distribution.
- Monthly claims trend.
- Severity distribution.
- Product-level summary.
- Pydantic request validation.
- Duplicate claim ID rejection.
- Decimal-based monetary aggregation.
- API-key protected analytics endpoints.
- Public health endpoint.

## Run

Set INSURECORE_ANALYTICS_API_KEY in the service process environment and run:

.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8002

## Endpoints

- GET /health
- POST /api/v1/analytics/claims/summary
- POST /api/v1/analytics/claims/status-breakdown
- POST /api/v1/analytics/claims/monthly-trend
- POST /api/v1/analytics/claims/severity-breakdown
- POST /api/v1/analytics/claims/product-summary

All analytics endpoints require X-API-Key.

## Request example

{
  "claims": [
    {
      "claim_id": "CLM-001",
      "status": "approved",
      "claim_amount": "10000.00",
      "settled_amount": "0",
      "product_type": "health",
      "created_at": "2026-01-10",
      "severity": 3
    }
  ]
}

## Limitations

- Synthetic educational input only.
- No direct production database integration.
- No automated fraud determination or claim approval.
- Severity is a supplied descriptive field, not a validated risk model.
- No personal customer information is required by the analytics schema.
- API key is service-level authentication, not user-level RBAC.
- No production-scale load test has been performed.
