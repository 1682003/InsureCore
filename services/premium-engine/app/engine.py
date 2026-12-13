from app.rules import BASE_RATES, RISK_MULTIPLIERS, DEDUCTIBLE_DISCOUNTS, TAX_RATE, DISCLAIMER

def calculate_premium(request):
    base = request.coverage_amount * BASE_RATES[request.product_type] * request.term_months / 12
    risk_adjustment = base * (RISK_MULTIPLIERS[request.risk_score] - 1)
    band = min(5, int(request.deductible / request.coverage_amount * 20))
    discount = base * DEDUCTIBLE_DISCOUNTS[band]
    subtotal = max(0, base + risk_adjustment - discount)
    tax = subtotal * TAX_RATE
    return {"currency": "INR", "base_premium": round(base, 2), "risk_adjustment": round(risk_adjustment, 2), "deductible_discount": round(discount, 2), "tax": round(tax, 2), "total_premium": round(subtotal + tax, 2), "calculation_disclaimer": DISCLAIMER}

def check_policy_eligibility(request):
    reasons = []
    if request.policy_status != "active": reasons.append("Policy is not active.")
    if not request.effective_date <= request.event_date <= request.expiry_date: reasons.append("Event date is outside policy coverage dates.")
    return {"eligible": not reasons, "decision": "eligible_for_review" if not reasons else "not_eligible", "reasons": reasons, "disclaimer": "Preliminary rules check only; not an underwriting decision."}

def check_claim_eligibility(request):
    reasons = []
    if request.policy_status != "active": reasons.append("Policy is not active.")
    if not request.effective_date <= request.event_date <= request.expiry_date: reasons.append("Event date is outside policy coverage dates.")
    if request.excluded_event: reasons.append("Event is excluded.")
    if request.claim_amount > request.available_coverage: reasons.append("Claim exceeds available coverage.")
    return {"eligible": not reasons, "decision": "eligible_for_manual_review" if not reasons else "not_eligible", "reasons": reasons, "disclaimer": "Screening only; no claim approval, settlement, or payment."}