import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required.");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

const directory = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.join(directory, "seed", "seed.sql");

try {
  const sql = await fs.readFile(seedPath, "utf8");
  await pool.query(sql);
  console.log("Synthetic insurance seed data inserted successfully.");
} catch (error) {
  console.error("Seed operation failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}