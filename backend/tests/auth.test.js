import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import request from "supertest";
import pg from "pg";

import { app } from "../src/app.js";

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;

const describeDatabase = databaseUrl
  ? test
  : (name, options, fn) => {
      if (typeof options === "function") {
        return test(name, { skip: true }, options);
      }

      return test(name, { ...options, skip: true }, fn);
    };

describeDatabase("Authentication and authorization integration", async (t) => {
  const pool = new Pool({ connectionString: databaseUrl });

  const suffix = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const email = `auth-${suffix}@example.test`;
  const password = "Secure-Test-Password-2026!";

  let accessToken;
  let refreshToken;
  let rotatedFromToken;
  let userId;

  try {
    await t.test("Public registration creates policyholder only", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send({
          tenantCode: "INSURECORE-DEMO",
          fullName: "Authentication Test User",
          email,
          password
        });

      assert.equal(response.status, 201);
      assert.equal(response.body.data.user.role, "policyholder");

      accessToken = response.body.data.accessToken;
      refreshToken = response.body.data.refreshToken;
      userId = response.body.data.user.id;

      assert.ok(accessToken);
      assert.ok(refreshToken);
      assert.equal(response.body.data.user.password_hash, undefined);
    });

    await t.test("Public registration cannot assign administrator role", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send({
          tenantCode: "INSURECORE-DEMO",
          fullName: "Privilege Escalation Attempt",
          email: `attack-${suffix}@example.test`,
          password,
          role: "admin"
        });

      assert.equal(response.status, 400);
    });

    await t.test("Duplicate registration is rejected", async () => {
      const response = await request(app)
        .post("/api/v1/auth/register")
        .send({
          tenantCode: "INSURECORE-DEMO",
          fullName: "Duplicate Test User",
          email,
          password
        });

      assert.equal(response.status, 409);
    });

    await t.test("Login returns access and refresh tokens", async () => {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
          tenantCode: "INSURECORE-DEMO",
          email,
          password
        });

      assert.equal(response.status, 200);
      assert.ok(response.body.data.accessToken);
      assert.ok(response.body.data.refreshToken);
    });

    await t.test("Invalid password is rejected", async () => {
      const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
          tenantCode: "INSURECORE-DEMO",
          email,
          password: "Wrong-Password-2026!"
        });

      assert.equal(response.status, 401);
      assert.equal(response.body.error.code, "INVALID_CREDENTIALS");
    });

    await t.test("Protected profile requires authentication", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me");

      assert.equal(response.status, 401);
    });

    await t.test("Invalid bearer token is rejected", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", "Bearer invalid.token.value");

      assert.equal(response.status, 401);
    });

    await t.test("Authenticated user can read own profile", async () => {
      const response = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${accessToken}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.data.id, userId);
      assert.equal(response.body.data.role, "policyholder");
      assert.equal(response.body.data.password_hash, undefined);
    });

    await t.test("Policyholder cannot provision privileged accounts", async () => {
      const response = await request(app)
        .post("/api/v1/auth/users")
        .set("Authorization", `Bearer ${accessToken}`)
        .send({
          tenantCode: "INSURECORE-DEMO",
          fullName: "Unauthorized Administrator",
          email: `unauthorized-${suffix}@example.test`,
          password,
          role: "admin"
        });

      assert.equal(response.status, 403);
    });

    await t.test("Authenticated policyholder can access policy fixture endpoint", async () => {
      const response = await request(app)
        .get("/api/v1/policies")
        .set("Authorization", `Bearer ${accessToken}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.meta.source, "synthetic_demo_fixtures");
    });

    await t.test("Authenticated policyholder can access claim fixture endpoint", async () => {
      const response = await request(app)
        .get("/api/v1/claims")
        .set("Authorization", `Bearer ${accessToken}`);

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
      assert.equal(response.body.meta.source, "synthetic_demo_fixtures");
    });

    await t.test("Unauthenticated policy detail request is rejected", async () => {
      const response = await request(app)
        .get("/api/v1/policies/POL-2026-1001");

      assert.equal(response.status, 401);
    });

    await t.test("Unauthenticated claim detail request is rejected", async () => {
      const response = await request(app)
        .get("/api/v1/claims/CLM-2026-1001");

      assert.equal(response.status, 401);
    });
    await t.test("Refresh token rotation produces a new token", async () => {
      rotatedFromToken = refreshToken;

      const response = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken });

      assert.equal(response.status, 200);
      assert.ok(response.body.data.accessToken);
      assert.ok(response.body.data.refreshToken);
      assert.notEqual(response.body.data.refreshToken, rotatedFromToken);

      refreshToken = response.body.data.refreshToken;
      accessToken = response.body.data.accessToken;
    });

    await t.test("Reusing rotated token revokes its entire family", async () => {
      const oldHash = crypto
        .createHash("sha256")
        .update(rotatedFromToken)
        .digest("hex");

      const familyResult = await pool.query(
        `
        SELECT family_id
        FROM auth_sessions
        WHERE token_hash = $1
          AND user_id = $2
        `,
        [oldHash, userId]
      );

      assert.equal(familyResult.rowCount, 1);

      const familyId = familyResult.rows[0].family_id;

      const response = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken: rotatedFromToken });

      assert.equal(response.status, 401);
      assert.equal(response.body.error.code, "REFRESH_TOKEN_REUSE");

      const activeSessions = await pool.query(
        `
        SELECT COUNT(*)::integer AS count
        FROM auth_sessions
        WHERE family_id = $1
          AND revoked_at IS NULL
        `,
        [familyId]
      );

      assert.equal(activeSessions.rows[0].count, 0);

      const profile = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${accessToken}`);

      assert.equal(profile.status, 401);
    });

    await t.test("Security events are recorded", async () => {
      const result = await pool.query(
        `
        SELECT COUNT(*)::integer AS count
        FROM auth_security_events
        WHERE user_id = $1
        `,
        [userId]
      );

      assert.ok(result.rows[0].count >= 3);
    });

    await t.test("User password is stored as a bcrypt hash", async () => {
      const result = await pool.query(
        `
        SELECT password_hash
        FROM users
        WHERE id = $1
        `,
        [userId]
      );

      assert.equal(result.rowCount, 1);
      assert.ok(result.rows[0].password_hash.startsWith("$2"));
      assert.notEqual(result.rows[0].password_hash, password);
    });
  } finally {
    await pool.end();
  }
});