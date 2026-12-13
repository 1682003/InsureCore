from fastapi import Depends, FastAPI

from app.engine import (
    summarize_claims,
    status_breakdown,
    monthly_trend,
    severity_breakdown,
    product_summary
)
from app.schemas import AnalyticsRequest
from app.security import require_api_key

app = FastAPI(
    title="InsureCore Claims Analytics",
    version="1.0.0",
    description="Synthetic educational claims analytics service. Analytics are descriptive and are not automated claim decisions."
)


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "insurecore-claims-analytics",
        "version": "1.0.0"
    }


@app.post("/api/v1/analytics/claims/summary")
def claims_summary(request: AnalyticsRequest, authenticated: bool = Depends(require_api_key)):
    return summarize_claims(request.claims)


@app.post("/api/v1/analytics/claims/status-breakdown")
def claims_status_breakdown(request: AnalyticsRequest, authenticated: bool = Depends(require_api_key)):
    return {"items": status_breakdown(request.claims)}


@app.post("/api/v1/analytics/claims/monthly-trend")
def claims_monthly_trend(request: AnalyticsRequest, authenticated: bool = Depends(require_api_key)):
    return {"items": monthly_trend(request.claims)}


@app.post("/api/v1/analytics/claims/severity-breakdown")
def claims_severity_breakdown(request: AnalyticsRequest, authenticated: bool = Depends(require_api_key)):
    return {"items": severity_breakdown(request.claims)}


@app.post("/api/v1/analytics/claims/product-summary")
def claims_product_summary(request: AnalyticsRequest, authenticated: bool = Depends(require_api_key)):
    return {"items": product_summary(request.claims)}
