from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP


def money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def summarize_claims(claims):
    total = len(claims)
    status_counts = Counter(claim.status.value for claim in claims)
    product_counts = Counter(claim.product_type for claim in claims)

    requested = sum((claim.claim_amount for claim in claims), Decimal("0"))
    settled = sum((claim.settled_amount for claim in claims), Decimal("0"))

    approved = status_counts.get("approved", 0)
    settled_count = status_counts.get("settled", 0)
    rejected = status_counts.get("rejected", 0)
    high_severity = sum(1 for claim in claims if claim.severity >= 4)

    return {
        "total_claims": total,
        "status_counts": dict(sorted(status_counts.items())),
        "product_counts": dict(sorted(product_counts.items())),
        "total_requested_amount": money(requested),
        "total_settled_amount": money(settled),
        "average_claim_amount": money(requested / total),
        "approved_claims": approved,
        "settled_claims": settled_count,
        "rejected_claims": rejected,
        "high_severity_claims": high_severity,
        "approval_rate_percent": round(approved / total * 100, 2),
        "settlement_rate_percent": round(settled_count / total * 100, 2),
        "rejection_rate_percent": round(rejected / total * 100, 2),
        "disclaimer": "Synthetic educational analytics only. Not a real actuarial, fraud, underwriting or regulatory assessment."
    }


def status_breakdown(claims):
    counts = Counter(claim.status.value for claim in claims)

    return [
        {
            "status": status,
            "count": count,
            "percentage": round(count / len(claims) * 100, 2)
        }
        for status, count in sorted(counts.items())
    ]


def monthly_trend(claims):
    monthly = defaultdict(lambda: {
        "claim_count": 0,
        "requested_amount": Decimal("0"),
        "settled_amount": Decimal("0")
    })

    for claim in claims:
        key = claim.created_at.strftime("%Y-%m")
        monthly[key]["claim_count"] += 1
        monthly[key]["requested_amount"] += claim.claim_amount
        monthly[key]["settled_amount"] += claim.settled_amount

    return [
        {
            "month": month,
            "claim_count": values["claim_count"],
            "requested_amount": money(values["requested_amount"]),
            "settled_amount": money(values["settled_amount"])
        }
        for month, values in sorted(monthly.items())
    ]


def severity_breakdown(claims):
    counts = Counter(str(claim.severity) for claim in claims)

    return [
        {
            "severity": int(level),
            "count": counts.get(level, 0)
        }
        for level in ("1", "2", "3", "4", "5")
    ]


def product_summary(claims):
    grouped = defaultdict(lambda: {
        "count": 0,
        "requested_amount": Decimal("0"),
        "settled_amount": Decimal("0")
    })

    for claim in claims:
        item = grouped[claim.product_type]
        item["count"] += 1
        item["requested_amount"] += claim.claim_amount
        item["settled_amount"] += claim.settled_amount

    return [
        {
            "product_type": product,
            "claim_count": values["count"],
            "requested_amount": money(values["requested_amount"]),
            "settled_amount": money(values["settled_amount"])
        }
        for product, values in sorted(grouped.items())
    ]
