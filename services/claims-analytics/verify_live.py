import os
import sys
import json
import time
import httpx

BASE_URL = os.environ["INSURECORE_ANALYTICS_BASE_URL"]
API_KEY = os.environ["INSURECORE_ANALYTICS_API_KEY"]

HEADERS = {"X-API-Key": API_KEY}

PAYLOAD = {
    "claims": [
        {
            "claim_id": "LIVE-8004-001",
            "status": "approved",
            "claim_amount": "12000",
            "settled_amount": "0",
            "product_type": "health",
            "created_at": "2026-01-10",
            "severity": 3
        },
        {
            "claim_id": "LIVE-8004-002",
            "status": "settled",
            "claim_amount": "25000",
            "settled_amount": "20000",
            "product_type": "motor",
            "created_at": "2026-02-10",
            "severity": 5
        }
    ]
}

def check(condition, message):
    if not condition:
        raise RuntimeError("FAIL: " + message)
    print("PASS:", message)

def main():
    results = []

    with httpx.Client(timeout=10.0) as client:

        # Health
        health = None

        for attempt in range(20):
            try:
                response = client.get(BASE_URL + "/health")
                if response.status_code == 200:
                    health = response.json()
                    break
            except httpx.RequestError:
                pass
            time.sleep(1)

        check(
            health is not None and health.get("status") == "healthy",
            "Fresh service health"
        )

        # Authenticated summary
        response = client.post(
            BASE_URL + "/api/v1/analytics/claims/summary",
            headers=HEADERS,
            json=PAYLOAD
        )

        if response.status_code != 200:
            print("Summary HTTP status:", response.status_code)
            print("Summary response:", response.text[:2000])
            raise RuntimeError(
                "Authenticated claims summary failed."
            )

        summary = response.json()
        print("\nLIVE SUMMARY:")
        print(json.dumps(summary, indent=2, default=str))

        check(summary.get("total_claims") == 2, "Total claims equals 2")

        requested = float(summary["total_requested_amount"])
        settled = float(summary["total_settled_amount"])

        check(requested == 37000, "Requested amount equals 37000")
        check(settled == 20000, "Settled amount equals 20000")

        results.append("Authenticated summary: PASS")
        results.append("Requested amount: PASS")
        results.append("Settled amount: PASS")

        # Analytics breakdowns
        endpoints = [
            "status-breakdown",
            "monthly-trend",
            "severity-breakdown",
            "product-summary"
        ]

        for endpoint in endpoints:
            response = client.post(
                BASE_URL + "/api/v1/analytics/claims/" + endpoint,
                headers=HEADERS,
                json=PAYLOAD
            )

            if response.status_code != 200:
                print(endpoint, "HTTP:", response.status_code)
                print(response.text[:1500])
                raise RuntimeError(endpoint + " failed")

            data = response.json()

            check(
                isinstance(data.get("items"), list),
                endpoint + " response structure"
            )

            check(
                len(data["items"]) > 0,
                endpoint + " returns data"
            )

            results.append(endpoint + ": PASS")

        # Missing API key
        response = client.post(
            BASE_URL + "/api/v1/analytics/claims/summary",
            json=PAYLOAD
        )

        check(
            response.status_code == 401,
            "Missing API key rejected with HTTP 401"
        )

        # Incorrect API key
        response = client.post(
            BASE_URL + "/api/v1/analytics/claims/summary",
            headers={"X-API-Key": "incorrect-test-key"},
            json=PAYLOAD
        )

        check(
            response.status_code == 401,
            "Incorrect API key rejected with HTTP 401"
        )

        # Invalid claim amount
        invalid_payload = {
            "claims": [
                {
                    **PAYLOAD["claims"][0],
                    "claim_amount": "-100"
                }
            ]
        }

        response = client.post(
            BASE_URL + "/api/v1/analytics/claims/summary",
            headers=HEADERS,
            json=invalid_payload
        )

        check(
            response.status_code == 422,
            "Invalid claim amount rejected with HTTP 422"
        )

        results.extend([
            "Missing API key rejection: PASS",
            "Incorrect API key rejection: PASS",
            "Invalid input rejection: PASS"
        ])

    print("\nALL LIVE CHECKS PASSED.")
    return results

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print("\nLIVE VERIFICATION FAILED:", str(exc))
        sys.exit(1)
