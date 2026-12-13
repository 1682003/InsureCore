from datetime import date
from decimal import Decimal
from enum import Enum
from typing import List

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ClaimStatus(str, Enum):
    submitted = "submitted"
    under_review = "under_review"
    approved = "approved"
    rejected = "rejected"
    settled = "settled"
    closed = "closed"


class ClaimRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    claim_id: str = Field(min_length=1, max_length=80)
    status: ClaimStatus
    claim_amount: Decimal = Field(ge=0, le=Decimal("1000000000"))
    product_type: str = Field(min_length=2, max_length=40)
    created_at: date
    settled_amount: Decimal = Field(default=Decimal("0"), ge=0)
    severity: int = Field(default=1, ge=1, le=5)

    @field_validator("claim_id", "product_type")
    @classmethod
    def strip_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Value cannot be blank")
        return value

    @field_validator("settled_amount")
    @classmethod
    def settled_not_above_claim(cls, value, info):
        claim_amount = info.data.get("claim_amount")
        if claim_amount is not None and value > claim_amount:
            raise ValueError("Settled amount cannot exceed claim amount")
        return value


class AnalyticsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    claims: List[ClaimRecord] = Field(min_length=1, max_length=10000)

    @field_validator("claims")
    @classmethod
    def unique_claim_ids(cls, claims):
        ids = [claim.claim_id for claim in claims]
        if len(ids) != len(set(ids)):
            raise ValueError("Duplicate claim IDs are not allowed")
        return claims
