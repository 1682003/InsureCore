import crypto from "node:crypto";
import { pool } from "../db/pool.js";
import { AppError } from "../middleware/error-handler.js";
import { hashPassword, verifyPassword } from "../security/password.js";
import {
  createAccessToken,
  createRefreshToken,
  hashRefreshToken
} from "../security/tokens.js";

const REFRESH_DAYS = 7;
const MAX_FAILED_LOGINS = 8;
const LOCK_MINUTES = 15;

function refreshExpiry() {
  return new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);
}

function safeUser(user) {
  return {
    id: user.id,
    tenantId: user.tenant_id,
    fullName: user.full_name,
    email: user.email,
    role: user.role
  };
}

async function recordSecurityEvent(client, details) {
  await client.query(
    `
    INSERT INTO auth_security_events (
      tenant_id,
      user_id,
      event_type,
      ip_address,
      request_id,
      metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6::jsonb)
    `,
    [
      details.tenantId ?? null,
      details.userId ?? null,
      details.eventType,
      details.ipAddress ?? null,
      details.requestId ?? null,
      JSON.stringify(details.metadata ?? {})
    ]
  );
}

async function createSession(client, user, req, familyId = crypto.randomUUID()) {
  const refreshToken = createRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);

  const result = await client.query(
    `
    INSERT INTO auth_sessions (
      family_id,
      user_id,
      tenant_id,
      token_hash,
      expires_at,
      user_agent,
      ip_address
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id
    `,
    [
      familyId,
      user.id,
      user.tenant_id,
      tokenHash,
      refreshExpiry(),
      String(req.headers["user-agent"] ?? "").slice(0, 500),
      req.ip
    ]
  );

  const sessionId = result.rows[0].id;

  return {
    accessToken: createAccessToken(user, sessionId),
    refreshToken,
    tokenType: "Bearer",
    expiresIn: 900,
    refreshExpiresIn: REFRESH_DAYS * 24 * 60 * 60
  };
}

export async function registerUser(input, req) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tenantResult = await client.query(
      `
      SELECT id
      FROM tenants
      WHERE tenant_code = $1
        AND status = 'active'
      `,
      [input.tenantCode]
    );

    if (tenantResult.rowCount !== 1) {
      throw new AppError(
        400,
        "INVALID_TENANT",
        "The requested tenant is not available."
      );
    }

    const tenantId = tenantResult.rows[0].id;
    const email = input.email.toLowerCase();
    const passwordHash = await hashPassword(input.password);

    const customerResult = await client.query(
      `
      SELECT id
      FROM customers
      WHERE tenant_id = $1
        AND LOWER(email) = $2
      LIMIT 1
      `,
      [tenantId, email]
    );

    const userResult = await client.query(
      `
      INSERT INTO users (
        tenant_id,
        customer_id,
        full_name,
        email,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, $4, $5, 'policyholder')
      RETURNING *
      `,
      [
        tenantId,
        customerResult.rows[0]?.id ?? null,
        input.fullName,
        email,
        passwordHash
      ]
    );

    const user = userResult.rows[0];

    const tokens = await createSession(client, user, req);

    await recordSecurityEvent(client, {
      tenantId,
      userId: user.id,
      eventType: "user_registered",
      ipAddress: req.ip,
      requestId: req.requestId
    });

    await client.query("COMMIT");

    return {
      user: safeUser(user),
      ...tokens
    };
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw new AppError(
        409,
        "ACCOUNT_ALREADY_EXISTS",
        "An account with this email already exists."
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function loginUser(input, req) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `
      SELECT u.*
      FROM users u
      INNER JOIN tenants t ON t.id = u.tenant_id
      WHERE t.tenant_code = $1
        AND LOWER(u.email) = $2
      FOR UPDATE OF u
      `,
      [input.tenantCode, input.email.toLowerCase()]
    );

    if (result.rowCount !== 1) {
      await recordSecurityEvent(client, {
        eventType: "login_failed",
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: { reason: "invalid_credentials" }
      });

      await client.query("COMMIT");

      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect."
      );
    }

    const user = result.rows[0];

    if (
      user.status !== "active" ||
      (user.locked_until && new Date(user.locked_until) > new Date())
    ) {
      await recordSecurityEvent(client, {
        tenantId: user.tenant_id,
        userId: user.id,
        eventType: "login_blocked",
        ipAddress: req.ip,
        requestId: req.requestId
      });

      await client.query("COMMIT");

      throw new AppError(
        423,
        "ACCOUNT_UNAVAILABLE",
        "This account is temporarily unavailable."
      );
    }

    const passwordValid = await verifyPassword(
      input.password,
      user.password_hash
    );

    if (!passwordValid) {
      const attempts = user.failed_login_attempts + 1;

      await client.query(
        `
        UPDATE users
        SET failed_login_attempts = $2::integer,
            locked_until = CASE
              WHEN $2::integer >= $3::integer
              THEN NOW() + ($4::integer * INTERVAL '1 minute')
              ELSE NULL
            END,
            updated_at = NOW()
        WHERE id = $1
        `,
        [user.id, attempts, MAX_FAILED_LOGINS, LOCK_MINUTES]
      );

      await recordSecurityEvent(client, {
        tenantId: user.tenant_id,
        userId: user.id,
        eventType: "login_failed",
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: { reason: "invalid_credentials" }
      });

      await client.query("COMMIT");

      throw new AppError(
        attempts >= MAX_FAILED_LOGINS ? 423 : 401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect."
      );
    }

    await client.query(
      `
      UPDATE users
      SET failed_login_attempts = 0,
          locked_until = NULL,
          last_login_at = NOW(),
          updated_at = NOW()
      WHERE id = $1
      `,
      [user.id]
    );

    const tokens = await createSession(client, user, req);

    await recordSecurityEvent(client, {
      tenantId: user.tenant_id,
      userId: user.id,
      eventType: "login_success",
      ipAddress: req.ip,
      requestId: req.requestId
    });

    await client.query("COMMIT");

    return {
      user: safeUser(user),
      ...tokens
    };
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {}
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function refreshSession(refreshToken, req) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tokenHash = hashRefreshToken(refreshToken);

    const result = await client.query(
      `
      SELECT
        s.*,
        u.full_name,
        u.email,
        u.role,
        u.status AS user_status
      FROM auth_sessions s
      INNER JOIN users u
        ON u.id = s.user_id
       AND u.tenant_id = s.tenant_id
      WHERE s.token_hash = $1
      FOR UPDATE OF s
      `,
      [tokenHash]
    );

    if (result.rowCount !== 1) {
      await client.query("COMMIT");

      throw new AppError(
        401,
        "INVALID_REFRESH_TOKEN",
        "Refresh token is invalid."
      );
    }

    const session = result.rows[0];

    if (session.revoked_at) {
      await client.query(
        `
        UPDATE auth_sessions
        SET revoked_at = COALESCE(revoked_at, NOW())
        WHERE family_id = $1
        `,
        [session.family_id]
      );

      await recordSecurityEvent(client, {
        tenantId: session.tenant_id,
        userId: session.user_id,
        eventType: "refresh_token_reuse_detected",
        ipAddress: req.ip,
        requestId: req.requestId
      });

      await client.query("COMMIT");

      throw new AppError(
        401,
        "REFRESH_TOKEN_REUSE",
        "Refresh token reuse detected. The session family has been revoked."
      );
    }

    if (
      new Date(session.expires_at) <= new Date() ||
      session.user_status !== "active"
    ) {
      await client.query(
        `
        UPDATE auth_sessions
        SET revoked_at = COALESCE(revoked_at, NOW())
        WHERE family_id = $1
        `,
        [session.family_id]
      );

      await client.query("COMMIT");

      throw new AppError(
        401,
        "REFRESH_SESSION_EXPIRED",
        "Refresh session has expired."
      );
    }

    const user = {
      id: session.user_id,
      tenant_id: session.tenant_id,
      full_name: session.full_name,
      email: session.email,
      role: session.role
    };

    const tokens = await createSession(
      client,
      user,
      req,
      session.family_id
    );

    const newHash = hashRefreshToken(tokens.refreshToken);

    const newSessionResult = await client.query(
      "SELECT id FROM auth_sessions WHERE token_hash = $1",
      [newHash]
    );

    await client.query(
      `
      UPDATE auth_sessions
      SET revoked_at = NOW(),
          replaced_by = $2
      WHERE id = $1
      `,
      [session.id, newSessionResult.rows[0].id]
    );

    await recordSecurityEvent(client, {
      tenantId: session.tenant_id,
      userId: session.user_id,
      eventType: "refresh_token_rotated",
      ipAddress: req.ip,
      requestId: req.requestId
    });

    await client.query("COMMIT");

    return {
      user: safeUser(user),
      ...tokens
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {}

    throw error;
  } finally {
    client.release();
  }
}

export async function logoutSession(auth, req) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `
      UPDATE auth_sessions
      SET revoked_at = COALESCE(revoked_at, NOW())
      WHERE family_id = (
        SELECT family_id
        FROM auth_sessions
        WHERE id = $1
          AND user_id = $2
          AND tenant_id = $3
      )
      `,
      [auth.sessionId, auth.userId, auth.tenantId]
    );

    await recordSecurityEvent(client, {
      tenantId: auth.tenantId,
      userId: auth.userId,
      eventType: "logout",
      ipAddress: req.ip,
      requestId: req.requestId
    });

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function provisionUser(input, req, actor) {
  const passwordHash = await hashPassword(input.password);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const tenant = await client.query(
      `
      SELECT id
      FROM tenants
      WHERE tenant_code = $1
        AND status = 'active'
      `,
      [input.tenantCode]
    );

    if (tenant.rowCount !== 1) {
      throw new AppError(
        400,
        "INVALID_TENANT",
        "Tenant is not available."
      );
    }

    const result = await client.query(
      `
      INSERT INTO users (
        tenant_id,
        full_name,
        email,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, tenant_id, full_name, email, role, status
      `,
      [
        tenant.rows[0].id,
        input.fullName,
        input.email.toLowerCase(),
        passwordHash,
        input.role
      ]
    );

    await recordSecurityEvent(client, {
      tenantId: tenant.rows[0].id,
      userId: actor.userId,
      eventType: "user_provisioned",
      ipAddress: req.ip,
      requestId: req.requestId,
      metadata: {
        targetUserId: result.rows[0].id,
        assignedRole: input.role
      }
    });

    await client.query("COMMIT");

    return safeUser(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      throw new AppError(
        409,
        "ACCOUNT_ALREADY_EXISTS",
        "An account with this email already exists."
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function getCurrentUser(userId, tenantId) {
  const result = await pool.query(
    `
    SELECT id, tenant_id, full_name, email, role, status, created_at
    FROM users
    WHERE id = $1
      AND tenant_id = $2
      AND status = 'active'
    `,
    [userId, tenantId]
  );

  if (result.rowCount !== 1) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found.");
  }

  return safeUser(result.rows[0]);
}