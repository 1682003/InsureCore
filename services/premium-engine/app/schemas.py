from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, model_validator

class PremiumRequest(BaseModel):
    product_type: Literal["health", "motor", "property", "life"]
    age: int = Field(ge=18, le=100)
    coverage_amount: float = Field(gt=0, le=10000000)
    deductible: float = Field(ge=0)
    term_months: int = Field(ge=1, le=12)
    risk_score: int = Field(ge=1, le=5)

    @model_validator(mode="after")
    def check_deductible(self):
        if self.deductible >= self.coverage_amount:
            raise ValueError("Deductible must be below coverage amount")
        return self

class PolicyEligibilityRequest(BaseModel):
    policy_status: Literal["active", "pending", "cancelled", "expired"]
    effective_date: date
    expiry_date: date
    event_date: date

    @model_validator(mode="after")
    def check_dates(self):
        if self.expiry_date < self.effective_date:
            raise ValueError("Expiry date precedes effective date")
        return self

class ClaimEligibilityRequest(PolicyEligibilityRequest):
    coverage_limit: float = Field(gt=0)
    available_coverage: float = Field(ge=0)
    claim_amount: float = Field(gt=0)
    excluded_event: bool = False

    @model_validator(mode="after")
    def check_coverage(self):
        if self.available_coverage > self.coverage_limit:
            raise ValueError("Available coverage exceeds coverage limit")
        return self