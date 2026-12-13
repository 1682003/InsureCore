import { Router } from "express";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { AppError } from "../middleware/error-handler.js";

const router = Router();

router.use(authenticate);

function isValidEventDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}
function isPositiveMoney(value) {
  if (typeof value !== "string" || !/^\d{1,14}(\.\d{1,2})?$/.test(value)) {
    return false;
  }

  const [whole, fraction = ""] = value.split(".");
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));

  return cents > 0n;
}
const intakeSchema = z.object({
  policyId: z.string().uuid(),
  eventDate: z.string().refine(isValidEventDate, "A valid YYYY-MM-DD eventDate is required."),
  claimType: z.string().trim().min(2).max(50),
  description: z.string().trim().max(5000).optional(),
  requestedAmount: z.string().regex(/^\d{1,14}(\.\d{1,2})?$/).refine(isPositiveMoney, "Amount must be positive"),
  currency: z.string().length(3).default("INR")
}).strict();

const transitionSchema = z.object({
  status: z.enum([
    "under_review",
    "evidence_required",
    "approved",
    "rejected",
    "closed"
  ]),
  reason: z.string().trim().min(3).max(2000)
}).strict();

const settlementSchema = z.object({
  amount: z.string().regex(/^\d{1,14}(\.\d{1,2})?$/).refine(isPositiveMoney, "Amount must be positive"),
  paymentReference: z.string().trim().min(4).max(150)
}).strict();

function fail(status, code, message) {
  throw new AppError(status, code, message);
}

function hashRequest(value) {
  return createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}

function getIdempotencyKey(req) {
  const key = req.get("Idempotency-Key");

  if (
    typeof key !== "string" ||
    key.length < 8 ||
    key.length > 150 ||
    !/^[A-Za-z0-9._:-]+$/.test(key)
  ) {
    fail(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      "Provide a valid Idempotency-Key header."
    );
  }

  return key;
}

async function beginIdempotentOperation(
  client,
  tenantId,
  key,
  operation,
  body
) {
  const requestHash = hashRequest({ operation, body });

  await client.query(
    `
    INSERT INTO claim_workflow_idempotency
      (tenant_id, idempotency_key, operation, request_hash)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (tenant_id, idempotency_key) DO NOTHING
    `,
    [tenantId, key, operation, requestHash]
  );

  const result = await client.query(
    `
    SELECT operation, request_hash, response_body
    FROM claim_workflow_idempotency
    WHERE tenant_id = $1 AND idempotency_key = $2
    FOR UPDATE
    `,
    [tenantId, key]
  );

  const record = result.rows[0];

  if (!record) {
    fail(500, "IDEMPOTENCY_RECORD_MISSING", "Could not reserve operation.");
  }

  if (
    record.operation !== operation ||
    record.request_hash !== requestHash
  ) {
    fail(
      409,
      "IDEMPOTENCY_KEY_REUSED",
      "This idempotency key was already used for a different request."
    );
  }

  if (record.response_body !== null) {
    return {
      duplicate: true,
      response: record.response_body
    };
  }

  return { duplicate: false };
}

async function saveIdempotentResponse(
  client,
  tenantId,
  key,
  response
) {
  await client.query(
    `
    UPDATE claim_workflow_idempotency
    SET response_body = $3::jsonb
    WHERE tenant_id = $1 AND idempotency_key = $2
    `,
    [tenantId, key, JSON.stringify(response)]
  );
}

async function writeAudit(
  client,
  req,
  claimId,
  action,
  metadata
) {
  await client.query(
    `
    INSERT INTO audit_events (
      tenant_id,
      actor_id,
      entity_type,
      entity_id,
      action,
      request_id,
      metadata
    )
    VALUES ($1, $2, 'claim', $3, $4, $5, $6::jsonb)
    `,
    [
      req.auth.tenantId,
      req.auth.userId,
      claimId,
      action,
      req.requestId ?? null,
      JSON.stringify(metadata)
    ]
  );
}

async function transaction(callback) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function sendResult(res, result, requestId) {
  return res.status(result.duplicate ? 200 : 201).json({
    success: true,
    replayed: result.duplicate,
    data: result.response,
    requestId
  });
}

async function lockClaim(client, tenantId, claimNumber) {
  const result = await client.query(
    `
    SELECT *, event_date::text AS event_date_iso
    FROM claims
    WHERE tenant_id = $1 AND claim_number = $2
    FOR UPDATE
    `,
    [tenantId, claimNumber]
  );

  if (result.rowCount !== 1) {
    fail(404, "CLAIM_NOT_FOUND", "Claim was not found.");
  }

  return result.rows[0];
}

// ------------------------------------------------------------
// POST /claims/workflow
// Policyholder submits a claim against their own policy.
// ------------------------------------------------------------

router.post(
  "/",
  authorize("policyholder"),
  async (req, res, next) => {
    try {
      const parsed = intakeSchema.safeParse(req.body);

      if (!parsed.success) {
        return next(new AppError(
          422,
          "VALIDATION_ERROR",
          "Claim submission data is invalid.",
          parsed.error.flatten()
        ));
      }

      const input = parsed.data;
      const key = getIdempotencyKey(req);

      const result = await transaction(async (client) => {
        const idem = await beginIdempotentOperation(
          client,
          req.auth.tenantId,
          key,
          "claim_intake",
          input
        );

        if (idem.duplicate) {
          return { duplicate: true, response: idem.response };
        }

        const owner = await client.query(
          `
          SELECT customer_id
          FROM users
          WHERE id = $1 AND tenant_id = $2 AND status = 'active'
          `,
          [req.auth.userId, req.auth.tenantId]
        );

        const customerId = owner.rows[0]?.customer_id;

        if (!customerId) {
          fail(
            403,
            "CUSTOMER_PROFILE_REQUIRED",
            "Your account is not linked to a customer profile."
          );
        }

        const policyResult = await client.query(
          `
          SELECT id, status, coverage_amount, currency,
                 effective_from::text AS effective_from,
                 effective_until::text AS effective_until,
                 product_id
          FROM policies
          WHERE id = $1
            AND tenant_id = $2
            AND customer_id = $3
          FOR SHARE
          `,
          [input.policyId, req.auth.tenantId, customerId]
        );

        if (policyResult.rowCount !== 1) {
          fail(404, "POLICY_NOT_FOUND", "Your policy was not found.");
        }

        const policy = policyResult.rows[0];

        if (policy.status !== "active") {
          fail(409, "POLICY_NOT_ACTIVE", "Claims require an active policy.");
        }
        const eventDate = input.eventDate;
        const effectiveFrom = String(policy.effective_from).slice(0, 10);
        const effectiveUntil = String(policy.effective_until).slice(0, 10);

        if (
          eventDate < effectiveFrom ||
          eventDate > effectiveUntil
        ) {
          fail(
            422,
            "EVENT_OUTSIDE_POLICY_PERIOD",
            "The incident date is outside the policy coverage period."
          );
        }

        const exclusion = await client.query(
          `
          SELECT id
          FROM policy_exclusions
          WHERE tenant_id = $1
            AND product_id = $2
            AND active = TRUE
            AND LOWER(exclusion_code) = LOWER($3)
          LIMIT 1
          `,
          [req.auth.tenantId, policy.product_id, input.claimType]
        );

        if (exclusion.rowCount > 0) {
          fail(
            422,
            "CLAIM_TYPE_EXCLUDED",
            "This claim type is excluded by the synthetic policy rules."
          );
        }
        if (input.currency.toUpperCase() !== String(policy.currency).trim().toUpperCase()) {
          fail(422, "CURRENCY_MISMATCH", "Claim currency must match the policy currency.");
        }

        const coverageCheck = await client.query(
          "SELECT ($1::numeric <= $2::numeric) AS allowed",
          [input.requestedAmount, policy.coverage_amount]
        );

        if (!coverageCheck.rows[0]?.allowed) {
          fail(
            422,
            "AMOUNT_EXCEEDS_COVERAGE",
            "Requested amount exceeds policy coverage."
          );
        }

        const claimNumber =
          `CLM-${new Date().getUTCFullYear()}-${randomUUID().slice(0, 12).toUpperCase()}`;

        const inserted = await client.query(
          `
          INSERT INTO claims (
            tenant_id,
            claim_number,
            policy_id,
            claim_type,
            description,
            event_date,
            requested_amount,
            currency,
            status,
            submitted_by
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'submitted',$9)
          RETURNING *
          `,
          [
            req.auth.tenantId,
            claimNumber,
            input.policyId,
            input.claimType,
            input.description ?? null,
            input.eventDate,
            input.requestedAmount,
            input.currency.toUpperCase(),
            req.auth.userId
          ]
        );

        const claim = inserted.rows[0];

        await writeAudit(
          client,
          req,
          claim.id,
          "claim.submitted",
          { claimNumber, status: "submitted" }
        );

        const response = {
          claimId: claim.id,
          claimNumber: claim.claim_number,
          status: claim.status,
          requestedAmount: claim.requested_amount,
          currency: claim.currency
        };

        await saveIdempotentResponse(
          client,
          req.auth.tenantId,
          key,
          response
        );

        return { duplicate: false, response };
      });

      return sendResult(res, result, req.requestId);
    } catch (error) {
      next(error);
    }
  }
);

// ------------------------------------------------------------
// GET /claims/workflow
// Tenant-scoped persistent claim listing.
// ------------------------------------------------------------

router.get(
  "/",
  authorize("policyholder", "claims_officer", "finance_officer", "admin"),
  async (req, res, next) => {
    try {
      const page = Math.max(1, Math.min(100000, Number(req.query.page) || 1));
      const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
      const offset = (page - 1) * limit;

      const values = [req.auth.tenantId];
      let customerFilter = "";

      if (req.auth.role === "policyholder") {
        const owner = await pool.query(
          `SELECT customer_id FROM users WHERE id = $1 AND tenant_id = $2`,
          [req.auth.userId, req.auth.tenantId]
        );

        if (!owner.rows[0]?.customer_id) {
          fail(403, "CUSTOMER_PROFILE_REQUIRED", "Customer profile is missing.");
        }

        values.push(owner.rows[0].customer_id);
        customerFilter = `AND p.customer_id = $2`;
      }

      values.push(limit, offset);

      const result = await pool.query(
        `
        SELECT
          c.id,
          c.claim_number,
          c.claim_type,
          c.requested_amount,
          c.approved_amount,
          c.currency,
          c.status,
          c.version,
          c.created_at,
          c.updated_at,
          p.policy_number
        FROM claims c
        INNER JOIN policies p
          ON p.id = c.policy_id AND p.tenant_id = c.tenant_id
        WHERE c.tenant_id = $1
        ${customerFilter}
        ORDER BY c.created_at DESC
        LIMIT $${values.length - 1}
        OFFSET $${values.length}
        `,
        values
      );

      return res.status(200).json({
        success: true,
        data: result.rows,
        pagination: { page, limit, returned: result.rowCount },
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

// ------------------------------------------------------------
// GET /claims/workflow/:claimNumber
// ------------------------------------------------------------

router.get(
  "/:claimNumber",
  authorize("policyholder", "claims_officer", "finance_officer", "admin"),
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `
        SELECT c.*, p.policy_number, p.customer_id
        FROM claims c
        INNER JOIN policies p
          ON p.id = c.policy_id AND p.tenant_id = c.tenant_id
        WHERE c.tenant_id = $1 AND c.claim_number = $2
        `,
        [req.auth.tenantId, req.params.claimNumber]
      );

      if (result.rowCount !== 1) {
        fail(404, "CLAIM_NOT_FOUND", "Claim was not found.");
      }

      const claim = result.rows[0];

      if (req.auth.role === "policyholder") {
        const owner = await pool.query(
          `SELECT customer_id FROM users WHERE id = $1 AND tenant_id = $2`,
          [req.auth.userId, req.auth.tenantId]
        );

        if (!owner.rows[0]?.customer_id ||
            owner.rows[0].customer_id !== claim.customer_id) {
          fail(404, "CLAIM_NOT_FOUND", "Claim was not found.");
        }
      }

      const events = await pool.query(
        `
        SELECT action, actor_id, request_id, metadata, created_at
        FROM audit_events
        WHERE tenant_id = $1
          AND entity_type = 'claim'
          AND entity_id = $2
        ORDER BY created_at ASC
        `,
        [req.auth.tenantId, claim.id]
      );

      return res.status(200).json({
        success: true,
        data: claim,
        history: events.rows,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

// ------------------------------------------------------------
// PATCH /claims/workflow/:claimNumber/transition
// Claims officer controls review and decision transitions.
// ------------------------------------------------------------

router.patch(
  "/:claimNumber/transition",
  authorize("claims_officer"),
  async (req, res, next) => {
    try {
      const parsed = transitionSchema.safeParse(req.body);

      if (!parsed.success) {
        return next(new AppError(
          422,
          "VALIDATION_ERROR",
          "Transition data is invalid.",
          parsed.error.flatten()
        ));
      }

      const input = parsed.data;
      const key = getIdempotencyKey(req);

      const result = await transaction(async (client) => {
        const idem = await beginIdempotentOperation(
          client,
          req.auth.tenantId,
          key,
          "claim_transition",
          { claimNumber: req.params.claimNumber, ...input }
        );

        if (idem.duplicate) {
          return { duplicate: true, response: idem.response };
        }

        const claim = await lockClaim(
          client,
          req.auth.tenantId,
          req.params.claimNumber
        );

        const allowed = {
          submitted: ["under_review"],
          under_review: ["evidence_required", "approved", "rejected"],
          evidence_required: ["under_review"],
          rejected: ["closed"],
          approved: [],
          settled: [],
          closed: []
        };

        if (!(allowed[claim.status] ?? []).includes(input.status)) {
          fail(
            409,
            "INVALID_CLAIM_TRANSITION",
            `Transition from ${claim.status} to ${input.status} is not allowed.`
          );
        }

        if (input.status === "approved") {
          const policy = await client.query(
            `
            SELECT status, coverage_amount,
                   effective_from::text AS effective_from,
                   effective_until::text AS effective_until,
                   product_id
            FROM policies
            WHERE id = $1 AND tenant_id = $2
            FOR SHARE
            `,
            [claim.policy_id, req.auth.tenantId]
          );

          const approvalEventDate = claim.event_date_iso ? String(claim.event_date_iso).slice(0, 10) : null;

          const approvalPolicy = policy.rows[0];

          const dateEligible = Boolean(
            approvalEventDate &&
            approvalEventDate >= String(approvalPolicy?.effective_from ?? "").slice(0, 10) &&
            approvalEventDate <= String(approvalPolicy?.effective_until ?? "").slice(0, 10)
          );

          const approvalExclusion = policy.rowCount === 1
            ? await client.query(
                `
                SELECT id
                FROM policy_exclusions
                WHERE tenant_id = $1
                  AND product_id = $2
                  AND active = TRUE
                  AND LOWER(exclusion_code) = LOWER($3)
                LIMIT 1
                `,
                [req.auth.tenantId, approvalPolicy.product_id, claim.claim_type]
              )
            : null;
          const amountCheck = policy.rowCount === 1
            ? await client.query(
                "SELECT ($1::numeric <= $2::numeric) AS allowed",
                [claim.requested_amount, policy.rows[0].coverage_amount]
              )
            : null;

          if (
            policy.rowCount !== 1 ||
            policy.rows[0].status !== "active" ||
            !dateEligible ||
            approvalExclusion?.rowCount > 0 ||
            !amountCheck?.rows[0]?.allowed
          ) {
            fail(
              409,
              "POLICY_ELIGIBILITY_FAILED",
              "Policy is not eligible for this claim decision."
            );
          }
        }

        const approvedAmount =
          input.status === "approved"
            ? claim.requested_amount
            : claim.approved_amount;

        const updated = await client.query(
          `
          UPDATE claims
          SET status = $3::varchar,
              approved_amount = $4,
              reviewed_by = $5,
              reviewed_at = NOW(),
              decision_reason = $6,
              closed_at = CASE WHEN $3::varchar = 'closed' THEN NOW() ELSE closed_at END,
              closed_by = CASE WHEN $3::varchar = 'closed' THEN $5 ELSE closed_by END,
              version = version + 1,
              updated_at = NOW()
          WHERE id = $1 AND tenant_id = $2
          RETURNING id, claim_number, status, approved_amount, version, updated_at
          `,
          [
            claim.id,
            req.auth.tenantId,
            input.status,
            approvedAmount,
            req.auth.userId,
            input.reason
          ]
        );

        await writeAudit(
          client,
          req,
          claim.id,
          "claim.status_changed",
          {
            from: claim.status,
            to: input.status,
            reason: input.reason,
            version: updated.rows[0].version
          }
        );

        const response = updated.rows[0];

        await saveIdempotentResponse(
          client,
          req.auth.tenantId,
          key,
          response
        );

        return { duplicate: false, response };
      });

      return sendResult(res, result, req.requestId);
    } catch (error) {
      next(error);
    }
  }
);

// ------------------------------------------------------------
// POST /claims/workflow/:claimNumber/settlement
// Finance officer records a synthetic settlement.
// No real payment is initiated.
// ------------------------------------------------------------

router.post(
  "/:claimNumber/settlement",
  authorize("finance_officer"),
  async (req, res, next) => {
    try {
      const parsed = settlementSchema.safeParse(req.body);

      if (!parsed.success) {
        return next(new AppError(
          422,
          "VALIDATION_ERROR",
          "Settlement data is invalid.",
          parsed.error.flatten()
        ));
      }

      const input = parsed.data;
      const key = getIdempotencyKey(req);

      const result = await transaction(async (client) => {
        const idem = await beginIdempotentOperation(
          client,
          req.auth.tenantId,
          key,
          "claim_settlement",
          { claimNumber: req.params.claimNumber, ...input }
        );

        if (idem.duplicate) {
          return { duplicate: true, response: idem.response };
        }

        const claim = await lockClaim(
          client,
          req.auth.tenantId,
          req.params.claimNumber
        );

        if (claim.status !== "approved") {
          fail(
            409,
            "CLAIM_NOT_APPROVED",
            "Only approved claims can be settled."
          );
        }

        const amountCheck = claim.approved_amount === null
          ? null
          : await client.query(
              "SELECT ($1::numeric <= $2::numeric) AS allowed",
              [input.amount, claim.approved_amount]
            );

        if (
          claim.approved_amount === null ||
          !amountCheck?.rows[0]?.allowed
        ) {
          fail(
            422,
            "SETTLEMENT_AMOUNT_INVALID",
            "Settlement amount exceeds the approved amount."
          );
        }

        const inserted = await client.query(
          `
          INSERT INTO claim_settlements (
            tenant_id,
            claim_id,
            amount,
            currency,
            payment_reference,
            settled_by
          )
          VALUES ($1,$2,$3,$4,$5,$6)
          RETURNING id, amount, currency, payment_reference, status, created_at
          `,
          [
            req.auth.tenantId,
            claim.id,
            input.amount,
            claim.currency,
            input.paymentReference,
            req.auth.userId
          ]
        );

        const updated = await client.query(
          `
          UPDATE claims
          SET status = 'settled',
              version = version + 1,
              updated_at = NOW()
          WHERE id = $1 AND tenant_id = $2 AND status = 'approved'
          RETURNING claim_number, status, version
          `,
          [claim.id, req.auth.tenantId]
        );

        if (updated.rowCount !== 1) {
          fail(409, "SETTLEMENT_CONFLICT", "Claim settlement state changed.");
        }

        await writeAudit(
          client,
          req,
          claim.id,
          "claim.settled",
          {
            amount: inserted.rows[0].amount,
            currency: inserted.rows[0].currency,
            paymentReference: input.paymentReference,
            settlementId: inserted.rows[0].id,
            note: "Synthetic settlement record; no external payment."
          }
        );

        const response = {
          claim: updated.rows[0],
          settlement: inserted.rows[0],
          externalPaymentInitiated: false
        };

        await saveIdempotentResponse(
          client,
          req.auth.tenantId,
          key,
          response
        );

        return { duplicate: false, response };
      });

      return sendResult(res, result, req.requestId);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
