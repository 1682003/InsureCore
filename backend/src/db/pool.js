import pg from "pg";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required.");
}

export const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  application_name: "insurecore-backend"
});

pool.on("error", (error) => {
  console.error({
    level: "error",
    message: "Unexpected idle PostgreSQL client error",
    error: error.message
  });
});

export async function checkDatabaseConnection() {
  const result = await pool.query(
    "SELECT current_database() AS database, NOW() AS checked_at"
  );

  return {
    connected: true,
    database: result.rows[0].database,
    checkedAt: result.rows[0].checked_at
  };
}

export async function closeDatabaseConnection() {
  await pool.end();
}