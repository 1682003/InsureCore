import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

import {
  createPaymentAdapter,
  createNotificationAdapter,
  createDocumentAdapter,
  verifyWebhookSignature,
  calculateRetryDelay
} from "../src/services/integration-adapters.js";

test("payment adapter creates a synthetic payment intent", async () => {
  const adapter = createPaymentAdapter();

  const result = await adapter.createPayment({
    amount: 1000,
    currency: "INR"
  });

  assert.equal(result.status, "simulated");
  assert.equal(result.amount, 1000);
  assert.equal(result.currency, "INR");
  assert.match(result.reference, /^MOCK-PAY-/);
  assert.match(result.message, /No money was transferred/);
});

test("notification adapter simulates email and SMS", async () => {
  const adapter = createNotificationAdapter();

  const result = await adapter.send({
    channel: "email",
    recipient: "demo@example.test"
  });

  assert.equal(result.status, "simulated");
  assert.equal(result.channel, "email");
  assert.match(result.message, /No email or SMS was sent/);
});

test("document adapter records metadata without uploading bytes", () => {
  const adapter = createDocumentAdapter();

  const result = adapter.createMetadata({
    fileName: "claim.pdf",
    contentType: "application/pdf",
    sizeBytes: 100
  });

  assert.equal(result.provider, "mock_metadata_storage");
  assert.match(result.reference, /^MOCK-DOC-/);
  assert.match(result.message, /Binary document content was not uploaded/);
});

test("valid webhook HMAC signature is accepted", () => {
  const secret = "test-webhook-secret-with-at-least-32-characters";
  const timestamp = String(Math.floor(Date.now() / 1000));
  const rawPayload = JSON.stringify({ eventId: "evt-1" });

  const signature = "sha256=" + crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawPayload}`)
    .digest("hex");

  assert.equal(
    verifyWebhookSignature({
      rawPayload,
      timestamp,
      signature,
      secret
    }),
    true
  );
});

test("invalid webhook signature is rejected", () => {
  assert.equal(
    verifyWebhookSignature({
      rawPayload: "{}",
      timestamp: String(Math.floor(Date.now() / 1000)),
      signature: "sha256=" + "a".repeat(64),
      secret: "test-webhook-secret-with-at-least-32-characters"
    }),
    false
  );
});

test("expired webhook timestamp is rejected", () => {
  const secret = "test-webhook-secret-with-at-least-32-characters";
  const timestamp = String(Math.floor(Date.now() / 1000) - 600);
  const rawPayload = "{}";

  const signature = "sha256=" + crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawPayload}`)
    .digest("hex");

  assert.equal(
    verifyWebhookSignature({
      rawPayload,
      timestamp,
      signature,
      secret
    }),
    false
  );
});

test("malformed webhook signature is rejected", () => {
  assert.equal(
    verifyWebhookSignature({
      rawPayload: "{}",
      timestamp: String(Math.floor(Date.now() / 1000)),
      signature: "invalid",
      secret: "test-webhook-secret-with-at-least-32-characters"
    }),
    false
  );
});

test("retry delay increases exponentially and is capped", () => {
  assert.equal(calculateRetryDelay(1), 30);
  assert.equal(calculateRetryDelay(2), 60);
  assert.equal(calculateRetryDelay(3), 120);
  assert.equal(calculateRetryDelay(10), 3600);
  assert.equal(calculateRetryDelay(100), 3600);
});