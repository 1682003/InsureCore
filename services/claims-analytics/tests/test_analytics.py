import os

os.environ["INSURECORE_ANALYTICS_API_KEY"] = "test-only-analytics-secret"

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
HEADERS = {"X-API-Key": "test-only-analytics-secret"}

PAYLOAD = {
    "claims": [
        {
            "claim_id": "CLM-001",
            "status": "approved",
            "claim_amount": "10000.00",
            "settled_amount": "0",
            "product_type": "health",
            "created_at": "2026-01-10",
            "severity": 3
        },
        {
            "claim_id": "CLM-002",
            "status": "settled",
            "claim_amount": "20000.00",
            "settled_amount": "15000.00",
            "product_type": "motor",
            "created_at": "2026-02-10",
            "severity": 5
        },
        {
            "claim_id": "CLM-003",
            "status": "rejected",
            "claim_amount": "5000.00",
            "settled_amount": "0",
            "product_type": "health",
            "created_at": "2026-02-20",
            "severity": 4
        }
    ]
}


def test_health_is_public():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_summary_requires_api_key():
    response = client.post("/api/v1/analytics/claims/summary", json=PAYLOAD)
    assert response.status_code == 401


def test_summary_returns_correct_totals():
    response = client.post("/api/v1/analytics/claims/summary", json=PAYLOAD, headers=HEADERS)
    assert response.status_code == 200
    data = response.json()
    assert data["total_claims"] == 3
    assert data["total_requested_amount"] == 35000
    assert data["total_settled_amount"] == 15000
    assert data["approved_claims"] == 1
    assert data["settled_claims"] == 1
    assert data["rejected_claims"] == 1
    assert data["high_severity_claims"] == 2
    assert data["approval_rate_percent"] == 33.33


def test_status_breakdown():
    response = client.post("/api/v1/analytics/claims/status-breakdown", json=PAYLOAD, headers=HEADERS)
    assert response.status_code == 200
    assert len(response.json()["items"]) == 3


def test_monthly_trend_is_sorted():
    response = client.post("/api/v1/analytics/claims/monthly-trend", json=PAYLOAD, headers=HEADERS)
    items = response.json()["items"]
    assert [item["month"] for item in items] == ["2026-01", "2026-02"]
    assert items[1]["claim_count"] == 2


def test_severity_breakdown():
    response = client.post("/api/v1/analytics/claims/severity-breakdown", json=PAYLOAD, headers=HEADERS)
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 5
    assert items[3]["count"] == 1
    assert items[4]["count"] == 1


def test_product_summary():
    response = client.post("/api/v1/analytics/claims/product-summary", json=PAYLOAD, headers=HEADERS)
    items = response.json()["items"]
    assert len(items) == 2
    health = next(item for item in items if item["product_type"] == "health")
    assert health["claim_count"] == 2
    assert health["requested_amount"] == 15000


def test_duplicate_claim_ids_rejected():
    payload = {"claims": [PAYLOAD["claims"][0], PAYLOAD["claims"][0]]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_negative_claim_amount_rejected():
    payload = {"claims": [{**PAYLOAD["claims"][0], "claim_amount": "-100"}]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_settled_amount_above_claim_rejected():
    payload = {"claims": [{**PAYLOAD["claims"][0], "settled_amount": "20000"}]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_invalid_severity_rejected():
    payload = {"claims": [{**PAYLOAD["claims"][0], "severity": 9}]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_invalid_date_rejected():
    payload = {"claims": [{**PAYLOAD["claims"][0], "created_at": "2026-02-30"}]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_unknown_fields_rejected():
    payload = {"claims": [{**PAYLOAD["claims"][0], "customer_password": "not-allowed"}]}
    response = client.post("/api/v1/analytics/claims/summary", json=payload, headers=HEADERS)
    assert response.status_code == 422


def test_wrong_api_key_rejected():
    response = client.post(
        "/api/v1/analytics/claims/summary",
        json=PAYLOAD,
        headers={"X-API-Key": "incorrect"}
    )
    assert response.status_code == 401


def test_empty_claim_list_rejected():
    response = client.post(
        "/api/v1/analytics/claims/summary",
        json={"claims": []},
        headers=HEADERS
    )
    assert response.status_code == 422


def test_claim_limit_is_enforced():
    response = client.post(
        "/api/v1/analytics/claims/summary",
        json={"claims": PAYLOAD["claims"] * 3334},
        headers=HEADERS
    )
    assert response.status_code == 422
