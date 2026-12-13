import statistics
import time
from app.schemas import PremiumRequest
from app.engine import calculate_premium
r = PremiumRequest(product_type="health", age=30, coverage_amount=500000, deductible=10000, term_months=12, risk_score=3)
times = []
for _ in range(10000):
    start = time.perf_counter()
    calculate_premium(r)
    times.append((time.perf_counter() - start) * 1000)
print("Iterations:", len(times))
print("Mean ms:", round(statistics.mean(times), 6))
print("Median ms:", round(statistics.median(times), 6))
print("Maximum ms:", round(max(times), 6))
print("Local microbenchmark only; not production load testing.")