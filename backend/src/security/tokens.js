import crypto from "node:crypto";
import jwt from "jsonwebtoken";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes.");
  }

  return secret;
}

export function createAccessToken(user, sessionId) {
  return jwt.sign(
    {
      tenantId: user.tenant_id,
      role: user.role,
      sid: sessionId
    },
    getJwtSecret(),
    {
      subject: user.id,
      issuer: "insurecore-api",
      audience: "insurecore-client",
      expiresIn: "15m",
      algorithm: "HS256"
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    issuer: "insurecore-api",
    audience: "insurecore-client",
    algorithms: ["HS256"]
  });
}

export function createRefreshToken() {
  return crypto.randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}