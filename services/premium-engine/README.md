# InsureCore Premium Engine

Python FastAPI service for synthetic premium calculation and preliminary eligibility screening.

## Run

Set INSURECORE_ENGINE_API_KEY before starting the service.

    .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8005

## Endpoints

- GET /health
- POST /api/v1/premium/quote
- POST /api/v1/eligibility/policy
- POST /api/v1/eligibility/claim

Business endpoints require X-API-Key.

## Tests

    .\.venv\Scripts\python.exe -m pytest -v

## Limitations

Rates and rules are synthetic illustrative examples, not actuarially validated or insurer-approved. Eligibility is not a binding coverage decision. No claims are approved, settled, or paid. No database persistence or live insurer integration is implemented.