import hmac
import os

from fastapi import Header, HTTPException


def require_api_key(x_api_key: str | None = Header(default=None)):
    expected = os.getenv("INSURECORE_ANALYTICS_API_KEY", "")

    if not expected:
        raise HTTPException(
            status_code=503,
            detail="Claims analytics service is not configured"
        )

    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing analytics API key"
        )

    return True
