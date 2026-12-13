import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import request from "supertest";
import pg from "pg";
import { app } from "../src/app.js";

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;

test("Claims workflow PostgreSQL integration", {
  skip: !databaseUrl
}, async (t) => {
  const pool = new Pool({ connectionString: databaseUrl });
  const suffix = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}`;
  const password = "Workflow-Test-Password-2026!";

  const emails = {
    policyholder: `workflow-policyholder-${suffix}@example.test`,
    claims: `workflow-claims-${suffix}@example.test`,
    finance: `workflow-finance-${suffix}@example.test`
  };

  const createdUsers = [];
  const createdClaims = [];
  const idempotencyPrefix = `wf-${suffix}`;

  let tenantId;
  let customerId;
  let policyId;
  let policyCurrency;
  let policyholderToken;
  let claimsToken;
  let financeToken;

  try {
    const tenantResult = await pool.query(
      "SELECT id FROM tenants WHERE tenant_code = $1",
      ["INSURECORE-DEMO"]
    );

    assert.equal(tenantResult.rowCount, 1);
    tenantId = tenantResult.rows[0].id;

    const policyResult = await pool.query(
      `
      SELECT id, customer_id, currency,
             effective_from::text AS effective_from,
             effective_until::text AS effective_until,
             product_id
      FROM policies
      WHERE tenant_id = $1 AND status = 'active'
      ORDER BY created_at
      LIMIT 1
      `,
      [tenantId]
    );

    assert.equal(policyResult.rowCount, 1);
    policyId = policyResult.rows[0].id;
    customerId = policyResult.rows[0].customer_id;
    policyCurrency = String(policyResult.rows[0].currency).trim();
    const eventDate = String(policyResult.rows[0].effective_from).slice(0, 10);
    const eventDateMilliseconds = Date.parse(`${eventDate}T00:00:00.000Z`);
    if (!Number.isFinite(eventDateMilliseconds)) {
      throw new Error(`Invalid policy effective_from date: ${eventDate}`);
    }
    const outsidePolicyDate = new Date(
      eventDateMilliseconds - 86400000
    ).toISOString().slice(0, 10);
    const productId = policyResult.rows[0].product_id;

    async function createUser(email, role, linkCustomer) {
      const registration = await request(app)
        .post("/api/v1/auth/register")
        .send({
          tenantCode: "INSURECORE-DEMO",
          fullName: `Workflow ${role}`,
          email,
          password
        });

      assert.equal(registration.status, 201, JSON.stringify(registration.body));

      const userId = registration.body.data.user.id;
      createdUsers.push(userId);

      await pool.query(
        `
        UPDATE users
        SET role = $2, customer_id = $3
        WHERE id = $1 AND tenant_id = $4
        `,
        [userId, role, linkCustomer ? customerId : null, tenantId]
      );

      const login = await request(app)
        .post("/api/v1/auth/login")
        .send({
          tenantCode: "INSURECORE-DEMO",
          email,
          password
        });

      assert.equal(login.status, 200, JSON.stringify(login.body));

      return login.body.data.accessToken;
    }

    policyholderToken = await createUser(
      emails.policyholder,
      "policyholder",
      true
    );

    claimsToken = await createUser(
      emails.claims,
      "claims_officer",
      false
    );

    financeToken = await createUser(
      emails.finance,
      "finance_officer",
      false
    );

    const intakeKey = `${idempotencyPrefix}-intake`;
    const claimAmount = "1000.25";

    let intake;

    await t.test("Policyholder can submit a database-backed claim", async () => {
      intake = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", intakeKey)
        .send({
          policyId,
          claimType: "property_damage",
          description: "Synthetic integration test claim",
          eventDate,
          requestedAmount: claimAmount,
          currency: policyCurrency
        });

      assert.equal(intake.status, 201, JSON.stringify(intake.body));
      assert.equal(intake.body.data.status, "submitted");
      assert.equal(intake.body.replayed, false);

      createdClaims.push(intake.body.data.claimId);
    });

    await t.test("Same intake key replays without creating another claim", async () => {
      const replay = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", intakeKey)
        .send({
          policyId,
          claimType: "property_damage",
          description: "Synthetic integration test claim",
          eventDate,
          requestedAmount: claimAmount,
          currency: policyCurrency
        });

      assert.equal(replay.status, 200, JSON.stringify(replay.body));
      assert.equal(replay.body.replayed, true);
      assert.equal(replay.body.data.claimId, intake.body.data.claimId);

      const count = await pool.query(
        "SELECT COUNT(*)::integer AS count FROM claims WHERE id = $1",
        [intake.body.data.claimId]
      );

      assert.equal(count.rows[0].count, 1);
    });

    await t.test("Reusing an idempotency key with different input is rejected", async () => {
      const replay = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", intakeKey)
        .send({
          policyId,
          claimType: "motor_damage",
          eventDate,
          requestedAmount: "1000.25",
          currency: policyCurrency
        });

      assert.equal(replay.status, 409);
      assert.equal(replay.body.error.code, "IDEMPOTENCY_KEY_REUSED");
    });

    await t.test("Currency mismatch is rejected", async () => {
      const otherCurrency = policyCurrency === "INR" ? "USD" : "INR";

      const response = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-currency`)
        .send({
          policyId,
          claimType: "property_damage",
          eventDate,
          requestedAmount: "100.00",
          currency: otherCurrency
        });

      assert.equal(response.status, 422);
      assert.equal(response.body.error.code, "CURRENCY_MISMATCH");
    });

    await t.test("Claim event date outside policy period is rejected", async () => {
      const response = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-outside-date`)
        .send({
          policyId,
          eventDate: outsidePolicyDate,
          claimType: "property_damage",
          requestedAmount: "100.00",
          currency: policyCurrency
        });

      assert.equal(response.status, 422, JSON.stringify(response.body));
      assert.equal(
        response.body.error.code,
        "EVENT_OUTSIDE_POLICY_PERIOD"
      );
    });

    await t.test("Excluded claim type is rejected", async () => {
      const excludedCode = `excluded_${suffix}`.slice(0, 50);

      await pool.query(
        `
        INSERT INTO policy_exclusions (
          tenant_id, product_id, exclusion_code, description, active
        )
        VALUES ($1, $2, $3, $4, TRUE)
        `,
        [
          tenantId,
          productId,
          excludedCode,
          "Synthetic integration-test exclusion"
        ]
      );

      try {
        const response = await request(app)
          .post("/api/v1/claims/workflow")
          .set("Authorization", `Bearer ${policyholderToken}`)
          .set("Idempotency-Key", `${idempotencyPrefix}-excluded`)
          .send({
            policyId,
            eventDate,
            claimType: excludedCode,
            requestedAmount: "100.00",
            currency: policyCurrency
          });

        assert.equal(response.status, 422, JSON.stringify(response.body));
        assert.equal(response.body.error.code, "CLAIM_TYPE_EXCLUDED");
      } finally {
        await pool.query(
          `
          DELETE FROM policy_exclusions
          WHERE tenant_id = $1
            AND product_id = $2
            AND exclusion_code = $3
          `,
          [tenantId, productId, excludedCode]
        );
      }
    });

    await t.test("Missing event date is rejected", async () => {
      const response = await request(app)
        .post("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-missing-date`)
        .send({
          policyId,
          claimType: "property_damage",
          requestedAmount: "100.00",
          currency: policyCurrency
        });

      assert.equal(response.status, 422);
    });
    await t.test("Wrong role cannot perform claim review", async () => {
      const response = await request(app)
        .patch(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/transition`)
        .set("Authorization", `Bearer ${policyholderToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-wrong-role`)
        .send({
          status: "under_review",
          reason: "Unauthorized test"
        });

      assert.equal(response.status, 403);
    });

    await t.test("Claims officer can move submitted claim to review", async () => {
      const response = await request(app)
        .patch(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/transition`)
        .set("Authorization", `Bearer ${claimsToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-review`)
        .send({
          status: "under_review",
          reason: "Initial review started"
        });

      assert.equal(response.status, 201, JSON.stringify(response.body));
      assert.equal(response.body.data.status, "under_review");
    });

    await t.test("Claims officer can approve eligible claim", async () => {
      const response = await request(app)
        .patch(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/transition`)
        .set("Authorization", `Bearer ${claimsToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-approve`)
        .send({
          status: "approved",
          reason: "Synthetic eligibility checks passed"
        });

      assert.equal(response.status, 201, JSON.stringify(response.body));
      assert.equal(response.body.data.status, "approved");
    });

    await t.test("Policyholder can retrieve own claim and audit history", async () => {
      const response = await request(app)
        .get(`/api/v1/claims/workflow/${intake.body.data.claimNumber}`)
        .set("Authorization", `Bearer ${policyholderToken}`);

      assert.equal(response.status, 200, JSON.stringify(response.body));
      assert.ok(Array.isArray(response.body.history));
      assert.ok(response.body.history.length >= 3);
    });

    await t.test("Finance officer can settle an approved claim once", async () => {
      const response = await request(app)
        .post(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/settlement`)
        .set("Authorization", `Bearer ${financeToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-settlement`)
        .send({
          amount: claimAmount,
          paymentReference: `SYN-${suffix}`
        });

      assert.equal(response.status, 201, JSON.stringify(response.body));
      assert.equal(response.body.data.claim.status, "settled");
      assert.equal(response.body.data.externalPaymentInitiated, false);
    });

    await t.test("Settlement idempotency replays the original result", async () => {
      const response = await request(app)
        .post(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/settlement`)
        .set("Authorization", `Bearer ${financeToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-settlement`)
        .send({
          amount: claimAmount,
          paymentReference: `SYN-${suffix}`
        });

      assert.equal(response.status, 200, JSON.stringify(response.body));
      assert.equal(response.body.replayed, true);
    });

    await t.test("Different key cannot settle an already settled claim", async () => {
      const response = await request(app)
        .post(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/settlement`)
        .set("Authorization", `Bearer ${financeToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-settlement-again`)
        .send({
          amount: claimAmount,
          paymentReference: `SYN-AGAIN-${suffix}`
        });

      assert.equal(response.status, 409);
      assert.equal(response.body.error.code, "CLAIM_NOT_APPROVED");
    });

    await t.test("Exactly one settlement row exists for the claim", async () => {
      const result = await pool.query(
        `
        SELECT COUNT(*)::integer AS count
        FROM claim_settlements
        WHERE tenant_id = $1 AND claim_id = $2
        `,
        [tenantId, intake.body.data.claimId]
      );

      assert.equal(result.rows[0].count, 1);
    });

    await t.test("Finance role cannot access claims review transition", async () => {
      const response = await request(app)
        .patch(`/api/v1/claims/workflow/${intake.body.data.claimNumber}/transition`)
        .set("Authorization", `Bearer ${financeToken}`)
        .set("Idempotency-Key", `${idempotencyPrefix}-finance-transition`)
        .send({
          status: "closed",
          reason: "Unauthorized transition"
        });

      assert.equal(response.status, 403);
    });

    await t.test("Workflow listing is tenant-backed and returns claim", async () => {
      const response = await request(app)
        .get("/api/v1/claims/workflow")
        .set("Authorization", `Bearer ${policyholderToken}`);

      assert.equal(response.status, 200, JSON.stringify(response.body));
      assert.ok(
        response.body.data.some(
          (claim) => claim.claim_number === intake.body.data.claimNumber
        )
      );
    });

    await t.test("Database audit records the workflow transitions", async () => {
      const result = await pool.query(
        `
        SELECT action
        FROM audit_events
        WHERE tenant_id = $1
          AND entity_type = 'claim'
          AND entity_id = $2
        ORDER BY created_at
        `,
        [tenantId, intake.body.data.claimId]
      );

      const actions = result.rows.map((row) => row.action);

      assert.ok(actions.includes("claim.submitted"));
      assert.ok(actions.includes("claim.status_changed"));
      assert.ok(actions.includes("claim.settled"));
    });

  } finally {
    try {
      await pool.query(
        `
        DELETE FROM claim_settlements
        WHERE tenant_id = $1
          AND claim_id IN (
            SELECT id FROM claims WHERE submitted_by = ANY($2::uuid[])
          )
        `,
        [tenantId ?? null, createdUsers]
      );

      await pool.query(
        `
        DELETE FROM audit_events
        WHERE tenant_id = $1
          AND entity_type = 'claim'
          AND entity_id IN (
            SELECT id FROM claims WHERE submitted_by = ANY($2::uuid[])
          )
        `,
        [tenantId ?? null, createdUsers]
      );

      await pool.query(
        `
        DELETE FROM claim_workflow_idempotency
        WHERE tenant_id = $1
          AND idempotency_key LIKE $2
        `,
        [tenantId ?? null, `${idempotencyPrefix}%`]
      );

      await pool.query(
        "DELETE FROM claims WHERE submitted_by = ANY($1::uuid[])",
        [createdUsers]
      );

      if (createdUsers.length) {
        await pool.query(
          "DELETE FROM auth_security_events WHERE user_id = ANY($1::uuid[])",
          [createdUsers]
        );

        await pool.query(
          "DELETE FROM auth_sessions WHERE user_id = ANY($1::uuid[])",
          [createdUsers]
        );

        await pool.query(
          "DELETE FROM users WHERE id = ANY($1::uuid[])",
          [createdUsers]
        );
      }
    } finally {
      await pool.end();
    }
  }
});