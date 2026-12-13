import statistics
import time
from datetime import date
from decimal import Decimal

from app.schemas import ClaimRecord, ClaimStatus
from app.engine import summarize_claims, monthly_trend, status_breakdown

claims = []

for index in range(1000):
    claims.append(
        ClaimRecord(
            claim_id=f"BENCH-{index}",
            status=list(ClaimStatus)[index % len(ClaimStatus)],
            claim_amount=Decimal("12500.50"),
            settled_amount=Decimal("5000.00"),
            product_type=["health", "motor", "life", "property"][index % 4],
            created_at=date(2026, (index % 12) + 1, 15),
            severity=(index % 5) + 1
        )
    )

samples = []

for _ in range(100):
    start = time.perf_counter()
    summarize_claims(claims)
    status_breakdown(claims)
    monthly_trend(claims)
    samples.append((time.perf_counter() - start) * 1000)

print("Claims per iteration:", len(claims))
print("Iterations:", len(samples))
print("Mean milliseconds:", round(statistics.mean(samples), 4))
print("Median milliseconds:", round(statistics.median(samples), 4))
print("Maximum milliseconds:", round(max(samples), 4))
print("Local microbenchmark only; not production load testing.")
