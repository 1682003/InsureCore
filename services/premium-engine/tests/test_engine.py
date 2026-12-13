import os
from datetime import date
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.schemas import PremiumRequest, PolicyEligibilityRequest, ClaimEligibilityRequest
from app.engine import calculate_premium, check_policy_eligibility, check_claim_eligibility

os.environ["INSURECORE_ENGINE_API_KEY"] = "test-only-key"
client = TestClient(app)
HEADERS = {"X-API-Key": "test-only-key"}

def test_premium_positive():
    r = PremiumRequest(product_type="health", age=30, coverage_amount=500000, deductible=10000, term_months=12, risk_score=3)
    assert calculate_premium(r)["total_premium"] > 0

def test_premium_deterministic():
    r = PremiumRequest(product_type="motor", age=30, coverage_amount=300000, deductible=5000, term_months=12, risk_score=2)
    assert calculate_premium(r) == calculate_premium(r)

def test_risk_changes_premium():
    common = dict(product_type="health", age=30, coverage_amount=500000, deductible=0, term_months=12)
    low = calculate_premium(PremiumRequest(**common, risk_score=1))
    high = calculate_premium(PremiumRequest(**common, risk_score=5))
    assert high["total_premium"] > low["total_premium"]

def test_deductible_validation():
    with pytest.raises(ValueError):
        PremiumRequest(product_type="health", age=30, coverage_amount=100000, deductible=100000, term_months=12, risk_score=3)

def test_policy_eligible():
    r = PolicyEligibilityRequest(policy_status="active", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2026,6,1))
    assert check_policy_eligibility(r)["eligible"]

def test_policy_inactive():
    r = PolicyEligibilityRequest(policy_status="expired", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2026,6,1))
    assert not check_policy_eligibility(r)["eligible"]

def test_policy_outside_dates():
    r = PolicyEligibilityRequest(policy_status="active", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2027,1,1))
    assert not check_policy_eligibility(r)["eligible"]

def test_claim_eligible():
    r = ClaimEligibilityRequest(policy_status="active", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2026,6,1), coverage_limit=500000, available_coverage=300000, claim_amount=100000)
    assert check_claim_eligibility(r)["eligible"]

def test_claim_exclusion():
    r = ClaimEligibilityRequest(policy_status="active", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2026,6,1), coverage_limit=500000, available_coverage=300000, claim_amount=100000, excluded_event=True)
    assert not check_claim_eligibility(r)["eligible"]

def test_claim_excess():
    r = ClaimEligibilityRequest(policy_status="active", effective_date=date(2026,1,1), expiry_date=date(2026,12,31), event_date=date(2026,6,1), coverage_limit=500000, available_coverage=50000, claim_amount=100000)
    assert not check_claim_eligibility(r)["eligible"]

def test_health_endpoint():
    assert client.get("/health").status_code == 200

def test_api_key_required():
    r = client.post("/api/v1/premium/quote", json={"product_type":"health","age":30,"coverage_amount":500000,"deductible":10000,"term_months":12,"risk_score":3})
    assert r.status_code == 401

def test_premium_api():
    r = client.post("/api/v1/premium/quote", headers=HEADERS, json={"product_type":"health","age":30,"coverage_amount":500000,"deductible":10000,"term_months":12,"risk_score":3})
    assert r.status_code == 200 and r.json()["total_premium"] > 0

def test_policy_api():
    r = client.post("/api/v1/eligibility/policy", headers=HEADERS, json={"policy_status":"active","effective_date":"2026-01-01","expiry_date":"2026-12-31","event_date":"2026-06-01"})
    assert r.status_code == 200 and r.json()["eligible"]

def test_claim_api():
    r = client.post("/api/v1/eligibility/claim", headers=HEADERS, json={"policy_status":"active","effective_date":"2026-01-01","expiry_date":"2026-12-31","event_date":"2026-06-01","coverage_limit":500000,"available_coverage":300000,"claim_amount":100000})
    assert r.status_code == 200 and r.json()["eligible"]

def test_invalid_age_rejected():
    r = client.post("/api/v1/premium/quote", headers=HEADERS, json={"product_type":"health","age":15,"coverage_amount":500000,"deductible":10000,"term_months":12,"risk_score":3})
    assert r.status_code == 422