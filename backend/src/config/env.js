import dotenv from "dotenv";

dotenv.config();

function parsePort(value) {
  const port = Number(value ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid TCP port.");
  }
  return port;
}

function parseTimeout(value) {
  const timeout = Number(value ?? 5000);
  if (!Number.isInteger(timeout) || timeout < 100 || timeout > 30000) {
    throw new Error("PREMIUM_ENGINE_TIMEOUT_MS must be between 100 and 30000.");
  }
  return timeout;
}

const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: parsePort(process.env.PORT),
  host: process.env.HOST ?? "127.0.0.1",
  allowedOrigins,
  isProduction: process.env.NODE_ENV === "production",
  premiumEngineUrl: (process.env.PREMIUM_ENGINE_URL ?? "http://127.0.0.1:8001").replace(/\/+$/, ""),
  premiumEngineApiKey: process.env.INSURECORE_ENGINE_API_KEY ?? "",
  premiumEngineTimeoutMs: parseTimeout(process.env.PREMIUM_ENGINE_TIMEOUT_MS)
});