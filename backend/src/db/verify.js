import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

try {
  const checks = [
    ["tenants", "SELECT COUNT(*)::int AS count FROM tenants"],
    ["customers", "SELECT COUNT(*)::int AS count FROM customers"],
    ["insurance_products", "SELECT COUNT(*)::int AS count FROM insurance_products"],
    ["policies", "SELECT COUNT(*)::int AS count FROM policies"],
    ["claims", "SELECT COUNT(*)::int AS count FROM claims"],
    ["audit_events", "SELECT COUNT(*)::int AS count FROM audit_events"],
    ["schema_migrations", "SELECT COUNT(*)::int AS count FROM schema_migrations"]
  ];

  const results = {};

  for (const [name, query] of checks) {
    const result = await pool.query(query);
    results[name] = result.rows[0].count;
  }

  const integrity = await pool.query(`
    SELECT
      COUNT(*) FILTER (
        WHERE c.policy_id IS NULL
      )::int AS orphan_claims,
      COUNT(*) FILTER (
        WHERE p.customer_id IS NULL
      )::int AS orphan_policies
    FROM policies p
    LEFT JOIN claims c ON c.policy_id = p.id
  `);

  console.log(JSON.stringify({
    success: true,
    database: "insurecore",
    tables: results,
    integrity: integrity.rows[0],
    checkedAt: new Date().toISOString()
  }, null, 2));

  if (
    results.tenants !== 1 ||
    results.customers !== 3 ||
    results.insurance_products !== 4 ||
    results.policies !== 3 ||
    results.claims !== 3 ||
    results.schema_migrations < 1
  ) {
    throw new Error("Database verification counts do not match expected synthetic records.");
  }

} catch (error) {
  console.error("Database verification failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}