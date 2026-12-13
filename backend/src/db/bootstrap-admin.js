import dotenv from "dotenv";
import pg from "pg";

import { hashPassword } from "../security/password.js";

dotenv.config();

const { Pool } = pg;

const required = [
  "DATABASE_URL",
  "BOOTSTRAP_ADMIN_EMAIL",
  "BOOTSTRAP_ADMIN_PASSWORD",
  "BOOTSTRAP_ADMIN_TENANT"
];

for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`${name} environment variable is required.`);
  }
}

const email = process.env.BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("Bootstrap administrator email is invalid.");
}

if (
  password.length < 12 ||
  Buffer.byteLength(password, "utf8") > 72 ||
  !/[a-z]/.test(password) ||
  !/[A-Z]/.test(password) ||
  !/[0-9]/.test(password) ||
  !/[^A-Za-z0-9]/.test(password)
) {
  throw new Error(
    "Bootstrap password must contain at least 12 characters, uppercase, lowercase, number and special character; maximum 72 UTF-8 bytes."
  );
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1
});

let transactionStarted = false;

try {
  await pool.query("BEGIN");
  transactionStarted = true;

  const tenant = await pool.query(
    `
    SELECT id
    FROM tenants
    WHERE tenant_code = $1
      AND status = 'active'
    FOR UPDATE
    `,
    [process.env.BOOTSTRAP_ADMIN_TENANT]
  );

  if (tenant.rowCount !== 1) {
    throw new Error("Bootstrap tenant was not found or is inactive.");
  }

  const tenantId = tenant.rows[0].id;

  // Serialize bootstrap attempts for the same tenant.
  await pool.query(
    "SELECT pg_advisory_xact_lock(hashtext($1))",
    [`insurecore-bootstrap-admin:${tenantId}`]
  );

  const existingAdmin = await pool.query(
    `
    SELECT id
    FROM users
    WHERE tenant_id = $1
      AND role = 'admin'
    LIMIT 1
    `,
    [tenantId]
  );

  if (existingAdmin.rowCount > 0) {
    throw new Error(
      "An administrator already exists for this tenant. Bootstrap is first-admin-only."
    );
  }

  const existingAccount = await pool.query(
    `
    SELECT id
    FROM users
    WHERE tenant_id = $1
      AND LOWER(email) = $2
    LIMIT 1
    `,
    [tenantId, email]
  );

  if (existingAccount.rowCount > 0) {
    throw new Error(
      "Account already exists. Bootstrap will not promote or modify an existing account."
    );
  }

  const passwordHash = await hashPassword(password);

  const result = await pool.query(
    `
    INSERT INTO users (
      tenant_id,
      full_name,
      email,
      password_hash,
      role
    )
    VALUES (
      $1,
      'InsureCore Administrator',
      $2,
      $3,
      'admin'
    )
    RETURNING id, email, role
    `,
    [tenantId, email, passwordHash]
  );

  await pool.query("COMMIT");
  transactionStarted = false;

  console.log(JSON.stringify({
    success: true,
    administrator: result.rows[0]
  }, null, 2));

} catch (error) {
  if (transactionStarted) {
    await pool.query("ROLLBACK");
  }

  throw error;
} finally {
  await pool.end();
}