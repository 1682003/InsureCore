import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2
});

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationDirectory = path.join(currentDirectory, "migrations");

async function runMigrations() {
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(150) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const files = (await fs.readdir(migrationDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const existing = await client.query(
        "SELECT version FROM schema_migrations WHERE version = $1",
        [file]
      );

      if (existing.rowCount > 0) {
        console.log(`SKIPPED ${file}`);
        continue;
      }

      const sql = await fs.readFile(
        path.join(migrationDirectory, file),
        "utf8"
      );

      console.log(`APPLYING ${file}`);

      await client.query("BEGIN");

      try {
        await client.query(sql);

        await client.query(
          "INSERT INTO schema_migrations(version) VALUES($1)",
          [file]
        );

        await client.query("COMMIT");

        console.log(`APPLIED ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }

    console.log("DATABASE MIGRATIONS COMPLETED.");
  } finally {
    client.release();
  }
}

try {
  await runMigrations();
} catch (error) {
  console.error("Migration failure:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}