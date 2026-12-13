import { AppError } from "./error-handler.js";
import { verifyAccessToken } from "../security/tokens.js";
import { pool } from "../db/pool.js";

export async function authenticate(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new AppError(
        401,
        "AUTHENTICATION_REQUIRED",
        "A valid access token is required."
      );
    }

    const token = authorization.slice(7).trim();

    if (!token || token.length > 4096) {
      throw new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Access token is invalid."
      );
    }

    let payload;

    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError(
        401,
        "INVALID_ACCESS_TOKEN",
        "Access token is invalid or expired."
      );
    }

    const result = await pool.query(
      `
      SELECT
        u.id,
        u.tenant_id,
        u.full_name,
        u.email,
        u.role,
        u.status,
        s.id AS session_id
      FROM users u
      INNER JOIN auth_sessions s
        ON s.user_id = u.id
       AND s.tenant_id = u.tenant_id
      WHERE u.id = $1
        AND u.tenant_id = $2
        AND s.id = $3
        AND s.revoked_at IS NULL
        AND s.expires_at > NOW()
        AND u.status = 'active'
      `,
      [payload.sub, payload.tenantId, payload.sid]
    );

    if (result.rowCount !== 1) {
      throw new AppError(
        401,
        "SESSION_REVOKED",
        "The session is no longer active."
      );
    }

    req.auth = {
      userId: result.rows[0].id,
      tenantId: result.rows[0].tenant_id,
      role: result.rows[0].role,
      sessionId: result.rows[0].session_id
    };

    req.user = {
      id: result.rows[0].id,
      tenantId: result.rows[0].tenant_id,
      fullName: result.rows[0].full_name,
      email: result.rows[0].email,
      role: result.rows[0].role
    };

    next();
  } catch (error) {
    next(error);
  }
}