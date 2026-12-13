import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";

import { pool } from "../db/pool.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";
import { AppError } from "../middleware/error-handler.js";

import {
  createPaymentAdapter,
  createNotificationAdapter,
  createDocumentAdapter,
  verifyWebhookSignature,
  calculateRetryDelay
} from "../services/integration-adapters.js";

import { getIntegrationConfiguration } from "../services/integration-config.js";

const router = Router();

const paymentAdapter = createPaymentAdapter();
const notificationAdapter = createNotificationAdapter();
const documentAdapter = createDocumentAdapter();

const uuidSchema = z.string().uuid();

const paymentSchema = z.object({
  claimId: uuidSchema.optional(),
  amount: z.number().positive().max(100000000),
  currency: z.string().regex(/^[A-Z]{3}$/),
  description: z.string().trim().min(3).max(200)
}).strict();

const notificationSchema = z.object({
  channel: z.enum(["email", "sms"]),
  recipient: z.string().trim().min(3).max(254),
  template: z.string().trim().min(2).max(100),
  variables: z.record(z.string(), z.union([
    z.string().max(500),
    z.number(),
    z.boolean()
  ])).default({})
}).strict();

const documentSchema = z.object({
  documentType: z.enum([
    "claim_evidence",
    "policy_document",
    "identity_document",
    "supporting_document"
  ]),
  fileName: z.string().trim().min(1).max(255),
  contentType: z.enum([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "text/plain"
  ]),
  sizeBytes: z.number().int().nonnegative().max(10 * 1024 * 1024),
  checksumSha256: z.string().regex(/^[a-f0-9]{64}$/i).optional()
}).strict();

function validationError(message) {
  return new AppError(400, "VALIDATION_ERROR", message);
}

function requireIdempotencyKey(req) {
  const key = req.get("Idempotency-Key");

  if (!key || key.length > 200 || !/^[A-Za-z0-9._:-]+$/.test(key)) {
    throw new AppError(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      "A valid Idempotency-Key header is required."
    );
  }

  return key;
}

function requestHash(value) {
  return crypto.createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex");
}

async function recordOutboundEvent({
  tenantId,
  provider,
  eventType,
  key,
  payload,
  requestId
}) {
  const hash = requestHash(payload);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `
      SELECT id, response_body, payload
      FROM integration_events
      WHERE tenant_id = $1
        AND provider = $2
        AND direction = 'outbound'
        AND idempotency_key = $3
      FOR UPDATE
      `,
      [tenantId, provider, key]
    );

    if (existing.rowCount) {
      const existingHash = requestHash(existing.rows[0].payload);

      if (existingHash !== hash) {
        throw new AppError(
          409,
          "IDEMPOTENCY_CONFLICT",
          "This idempotency key was already used with different input."
        );
      }

      await client.query("COMMIT");

      return {
        replayed: true,
        id: existing.rows[0].id,
        response: existing.rows[0].response_body
      };
    }

    const result = await client.query(
      `
      INSERT INTO integration_events (
        tenant_id,
        provider,
        event_type,
        direction,
        status,
        idempotency_key,
        payload,
        request_id,
        attempt_count
      )
      VALUES ($1, $2, $3, 'outbound', 'processing', $4, $5::jsonb, $6, 1)
      RETURNING id
      `,
      [
        tenantId,
        provider,
        eventType,
        key,
        JSON.stringify(payload),
        requestId
      ]
    );

    await client.query("COMMIT");

    return {
      replayed: false,
      id: result.rows[0].id,
      response: null
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function completeOutboundEvent(id, response) {
  await pool.query(
    `
    UPDATE integration_events
    SET status = 'succeeded',
        response_body = $2::jsonb,
        updated_at = NOW(),
        last_error = NULL,
        next_retry_at = NULL
    WHERE id = $1
    `,
    [id, JSON.stringify(response)]
  );
}

async function failOutboundEvent(id, error) {
  await pool.query(
    `
    UPDATE integration_events
    SET status = 'failed',
        last_error = $2,
        next_retry_at = NOW() + INTERVAL '30 seconds',
        updated_at = NOW()
    WHERE id = $1
    `,
    [id, String(error.message || "Integration adapter failed").slice(0, 1000)]
  ).catch(() => {});
}

router.get(
  "/status",
  authenticate,
  authorize("admin", "underwriter", "finance_officer"),
  async (req, res, next) => {
    try {
      const configuration = getIntegrationConfiguration();

      const result = await pool.query(
        `
        SELECT provider, direction, status, COUNT(*)::integer AS event_count
        FROM integration_events
        WHERE tenant_id = $1
        GROUP BY provider, direction, status
        ORDER BY provider, direction, status
        `,
        [req.auth.tenantId]
      );

      res.status(200).json({
        success: true,
        data: {
          configuration,
          eventStatistics: result.rows
        },
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/payments",
  authenticate,
  authorize("finance_officer", "admin"),
  async (req, res, next) => {
    let eventId;

    try {
      const parsed = paymentSchema.safeParse(req.body);

      if (!parsed.success) {
        throw validationError("Payment request is invalid.");
      }

      const key = requireIdempotencyKey(req);
      const input = parsed.data;

      if (input.claimId) {
        const claim = await pool.query(
          `
          SELECT c.id, c.status, c.approved_amount, c.currency
          FROM claims c
          WHERE c.id = $1
            AND c.tenant_id = $2
          `,
          [input.claimId, req.auth.tenantId]
        );

        if (!claim.rowCount) {
          throw new AppError(404, "CLAIM_NOT_FOUND", "Claim was not found.");
        }

        if (claim.rows[0].status !== "approved") {
          throw new AppError(
            409,
            "CLAIM_NOT_APPROVED",
            "Only approved claims can have a synthetic payment intent."
          );
        }

        if (
          Number(claim.rows[0].approved_amount) !== input.amount ||
          claim.rows[0].currency.trim() !== input.currency
        ) {
          throw new AppError(
            400,
            "PAYMENT_AMOUNT_MISMATCH",
            "Payment amount and currency must match the approved claim."
          );
        }
      }

      const stored = await recordOutboundEvent({
        tenantId: req.auth.tenantId,
        provider: paymentAdapter.provider,
        eventType: "payment.intent.created",
        key,
        payload: input,
        requestId: req.requestId
      });

      eventId = stored.id;

      if (stored.replayed) {
        return res.status(200).json({
          success: true,
          replayed: true,
          data: stored.response,
          requestId: req.requestId
        });
      }

      const response = await paymentAdapter.createPayment(input);

      await completeOutboundEvent(eventId, response);

      return res.status(201).json({
        success: true,
        replayed: false,
        data: response,
        requestId: req.requestId
      });
    } catch (error) {
      if (eventId) {
        await failOutboundEvent(eventId, error);
      }

      next(error);
    }
  }
);

router.post(
  "/notifications",
  authenticate,
  authorize("admin", "claims_officer", "finance_officer", "agent"),
  async (req, res, next) => {
    let eventId;

    try {
      const parsed = notificationSchema.safeParse(req.body);

      if (!parsed.success) {
        throw validationError("Notification request is invalid.");
      }

      const key = requireIdempotencyKey(req);
      const input = parsed.data;

      const stored = await recordOutboundEvent({
        tenantId: req.auth.tenantId,
        provider: notificationAdapter.provider,
        eventType: `notification.${input.channel}`,
        key,
        payload: input,
        requestId: req.requestId
      });

      eventId = stored.id;

      if (stored.replayed) {
        return res.status(200).json({
          success: true,
          replayed: true,
          data: stored.response,
          requestId: req.requestId
        });
      }

      const response = await notificationAdapter.send(input);

      await completeOutboundEvent(eventId, response);

      return res.status(201).json({
        success: true,
        replayed: false,
        data: response,
        requestId: req.requestId
      });
    } catch (error) {
      if (eventId) {
        await failOutboundEvent(eventId, error);
      }

      next(error);
    }
  }
);

router.post(
  "/documents",
  authenticate,
  authorize("policyholder", "agent", "underwriter", "claims_officer", "admin"),
  async (req, res, next) => {
    try {
      const parsed = documentSchema.safeParse(req.body);

      if (!parsed.success) {
        throw validationError("Document metadata is invalid.");
      }

      const input = parsed.data;
      const metadata = documentAdapter.createMetadata(input);

      const result = await pool.query(
        `
        INSERT INTO integration_documents (
          tenant_id,
          owner_user_id,
          document_type,
          file_name,
          content_type,
          size_bytes,
          storage_provider,
          storage_reference,
          checksum_sha256
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING
          id,
          document_type,
          file_name,
          content_type,
          size_bytes,
          storage_provider,
          storage_reference,
          checksum_sha256,
          created_at
        `,
        [
          req.auth.tenantId,
          req.auth.userId,
          input.documentType,
          input.fileName,
          input.contentType,
          input.sizeBytes,
          metadata.provider,
          metadata.reference,
          input.checksumSha256 || null
        ]
      );

      res.status(201).json({
        success: true,
        data: result.rows[0],
        warning: "Metadata only. No binary document was uploaded or stored.",
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/documents",
  authenticate,
  authorize("policyholder", "agent", "underwriter", "claims_officer", "finance_officer", "admin"),
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `
        SELECT
          id,
          document_type,
          file_name,
          content_type,
          size_bytes,
          storage_provider,
          storage_reference,
          checksum_sha256,
          created_at
        FROM integration_documents
        WHERE tenant_id = $1
          AND (
            owner_user_id = $2
            OR $3 IN ('admin', 'underwriter', 'claims_officer')
          )
        ORDER BY created_at DESC
        LIMIT 100
        `,
        [req.auth.tenantId, req.auth.userId, req.auth.role]
      );

      res.status(200).json({
        success: true,
        data: result.rows,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/events",
  authenticate,
  authorize("admin", "underwriter", "claims_officer", "finance_officer"),
  async (req, res, next) => {
    try {
      const result = await pool.query(
        `
        SELECT
          id,
          provider,
          event_type,
          direction,
          status,
          idempotency_key,
          external_reference,
          attempt_count,
          next_retry_at,
          last_error,
          request_id,
          created_at,
          updated_at
        FROM integration_events
        WHERE tenant_id = $1
        ORDER BY created_at DESC
        LIMIT 100
        `,
        [req.auth.tenantId]
      );

      res.status(200).json({
        success: true,
        data: result.rows,
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/events/:eventId/retry",
  authenticate,
  authorize("admin", "finance_officer"),
  async (req, res, next) => {
    try {
      if (!uuidSchema.safeParse(req.params.eventId).success) {
        throw validationError("Event ID must be a UUID.");
      }

      const result = await pool.query(
        `
        UPDATE integration_events
        SET status = 'pending',
            attempt_count = attempt_count + 1,
            next_retry_at = NOW(),
            updated_at = NOW(),
            last_error = NULL
        WHERE id = $1
          AND tenant_id = $2
          AND direction = 'outbound'
          AND status = 'failed'
          AND attempt_count < 5
        RETURNING id, provider, event_type, status, attempt_count, next_retry_at
        `,
        [req.params.eventId, req.auth.tenantId]
      );

      if (!result.rowCount) {
        throw new AppError(
          409,
          "RETRY_NOT_AVAILABLE",
          "Event was not found, is not failed, or reached its retry limit."
        );
      }

      res.status(200).json({
        success: true,
        data: result.rows[0],
        message: "Retry queued. No background worker is configured in this assessment.",
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/webhooks/:provider",
  async (req, res, next) => {
    try {
      const providerSchema = z.string().regex(/^[a-z0-9_-]{2,60}$/);

      if (!providerSchema.safeParse(req.params.provider).success) {
        throw validationError("Invalid provider name.");
      }

      const secret = process.env.INSURECORE_WEBHOOK_SECRET;

      if (!secret || secret.length < 32) {
        throw new AppError(
          503,
          "WEBHOOK_NOT_CONFIGURED",
          "Webhook verification is not configured."
        );
      }

      const timestamp = req.get("X-Webhook-Timestamp");
      const signature = req.get("X-Webhook-Signature");

      const rawPayload = JSON.stringify(req.body);

      const valid = verifyWebhookSignature({
        rawPayload,
        timestamp,
        signature,
        secret
      });

      if (!valid) {
        throw new AppError(
          401,
          "INVALID_WEBHOOK_SIGNATURE",
          "Webhook signature is invalid or expired."
        );
      }

      const bodySchema = z.object({
        tenantId: uuidSchema,
        eventId: z.string().min(1).max(200),
        eventType: z.string().min(2).max(100),
        data: z.record(z.string(), z.unknown()).default({})
      }).strict();

      const parsed = bodySchema.safeParse(req.body);

      if (!parsed.success) {
        throw validationError("Webhook payload is invalid.");
      }

      const input = parsed.data;

      const result = await pool.query(
        `
        INSERT INTO integration_events (
          tenant_id,
          provider,
          event_type,
          direction,
          status,
          idempotency_key,
          external_reference,
          payload,
          response_body,
          request_id
        )
        VALUES (
          $1, $2, $3, 'inbound', 'succeeded', $4, $5,
          $6::jsonb, $7::jsonb, $8
        )
        ON CONFLICT (
          tenant_id,
          provider,
          direction,
          idempotency_key
        )
        DO NOTHING
        RETURNING id
        `,
        [
          input.tenantId,
          req.params.provider,
          input.eventType,
          input.eventId,
          input.eventId,
          JSON.stringify(input.data),
          JSON.stringify({ accepted: true }),
          req.requestId
        ]
      );

      res.status(result.rowCount ? 202 : 200).json({
        success: true,
        replayed: result.rowCount === 0,
        message: "Signed webhook accepted and recorded.",
        requestId: req.requestId
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;