import { env } from "../config/env.js";
import { AppError } from "../middleware/error-handler.js";

export async function callPremiumEngine(path, payload, requestId) {
  if (!env.premiumEngineApiKey) {
    throw new AppError(
      503,
      "PREMIUM_ENGINE_NOT_CONFIGURED",
      "Premium calculation service is not configured."
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    env.premiumEngineTimeoutMs
  );

  try {
    let response;

    try {
      response = await fetch(`${env.premiumEngineUrl}${path}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": env.premiumEngineApiKey,
          ...(requestId ? { "X-Request-ID": requestId } : {})
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (error) {
      if (error.name === "AbortError" || controller.signal.aborted) {
        throw new AppError(
          504,
          "PREMIUM_ENGINE_TIMEOUT",
          "Premium calculation service timed out."
        );
      }

      throw new AppError(
        503,
        "PREMIUM_ENGINE_UNAVAILABLE",
        "Premium calculation service is temporarily unavailable."
      );
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new AppError(
        502,
        "PREMIUM_ENGINE_INVALID_RESPONSE",
        "Premium calculation service returned an invalid response."
      );
    }

    if (!response.ok) {
      if (response.status === 422) {
        throw new AppError(
          400,
          "PREMIUM_ENGINE_VALIDATION_FAILED",
          "Premium calculation service rejected the request."
        );
      }

      if (response.status === 401 || response.status === 403 || response.status === 503) {
        throw new AppError(
          503,
          "PREMIUM_ENGINE_UNAVAILABLE",
          "Premium calculation service is not currently available."
        );
      }

      throw new AppError(
        502,
        "PREMIUM_ENGINE_REQUEST_FAILED",
        "Premium calculation service could not process the request."
      );
    }

    return result;
  } finally {
    clearTimeout(timeout);
  }
}