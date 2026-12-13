from fastapi import FastAPI, Depends
from app.schemas import PremiumRequest, PolicyEligibilityRequest, ClaimEligibilityRequest
from app.engine import calculate_premium, check_policy_eligibility, check_claim_eligibility
from app.security import require_api_key

app = FastAPI(title="InsureCore Premium Engine", version="1.0.0")

@app.get("/health")
def health():
    return {"status": "healthy", "service": "premium-engine", "synthetic_data_only": True}

@app.post("/api/v1/premium/quote")
def premium_quote(request: PremiumRequest, _: bool = Depends(require_api_key)):
    return calculate_premium(request)

@app.post("/api/v1/eligibility/policy")
def policy_eligibility(request: PolicyEligibilityRequest, _: bool = Depends(require_api_key)):
    return check_policy_eligibility(request)

@app.post("/api/v1/eligibility/claim")
def claim_eligibility(request: ClaimEligibilityRequest, _: bool = Depends(require_api_key)):
    return check_claim_eligibility(request)