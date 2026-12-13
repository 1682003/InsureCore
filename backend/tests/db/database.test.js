import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;

test("Database connection is available", {
  skip: !databaseUrl
}, async () => {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const result = await pool.query("SELECT 1 AS value");
    assert.equal(result.rows[0].value, 1);
  } finally {
    await pool.end();
  }
});

test("Core insurance tables exist", {
  skip: !databaseUrl
}, async () => {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const result = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `);

    const names = result.rows.map((row) => row.table_name);

    for (const table of [
      "tenants",
      "customers",
      "insurance_products",
      "quote_requests",
      "policies",
      "claims",
      "audit_events"
    ]) {
      assert.ok(names.includes(table), `Missing table ${table}`);
    }
  } finally {
    await pool.end();
  }
});

test("Synthetic policy and claim records are linked", {
  skip: !databaseUrl
}, async () => {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::int AS count
      FROM claims c
      INNER JOIN policies p ON p.id = c.policy_id
      INNER JOIN tenants t ON t.id = c.tenant_id
      WHERE t.tenant_code = 'INSURECORE-DEMO'
    `);

    assert.equal(result.rows[0].count, 3);
  } finally {
    await pool.end();
  }
});

test("Database rejects negative claim amounts", {
  skip: !databaseUrl
}, async () => {
  const pool = new Pool({ connectionString: databaseUrl });

  try {
    await assert.rejects(
      pool.query(`
        INSERT INTO claims (
          tenant_id,
          claim_number,
          policy_id,
          claim_type,
          requested_amount
        )
        VALUES (
          '10000000-0000-4000-8000-000000000001',
          'CL-INVALID-001',
          '40000000-0000-4000-8000-000000000001',
          'test',
          -100
        )
      `)
    );
  } finally {
    await pool.end();
  }
});