import crypto from "node:crypto";

export function createPaymentAdapter() {
  return {
    provider: "synthetic_payment_gateway",

    async createPayment(input) {
      const reference = `MOCK-PAY-${crypto.randomUUID()}`;

      return {
        provider: this.provider,
        reference,
        status: "simulated",
        amount: input.amount,
        currency: input.currency,
        message: "Synthetic payment intent created. No money was transferred."
      };
    }
  };
}

export function createNotificationAdapter() {
  return {
    provider: "synthetic_notification_gateway",

    async send(input) {
      return {
        provider: this.provider,
        status: "simulated",
        channel: input.channel,
        recipient: input.recipient,
        message: "Notification delivery was simulated. No email or SMS was sent."
      };
    }
  };
}

export function createDocumentAdapter() {
  return {
    provider: "mock_metadata_storage",

    createMetadata(input) {
      return {
        provider: this.provider,
        reference: `MOCK-DOC-${crypto.randomUUID()}`,
        fileName: input.fileName,
        contentType: input.contentType,
        sizeBytes: input.sizeBytes,
        message: "Metadata recorded only. Binary document content was not uploaded."
      };
    }
  };
}

export function verifyWebhookSignature({
  rawPayload,
  timestamp,
  signature,
  secret,
  now = Date.now(),
  toleranceSeconds = 300
}) {
  if (
    typeof rawPayload !== "string" ||
    typeof timestamp !== "string" ||
    typeof signature !== "string" ||
    typeof secret !== "string" ||
    !secret
  ) {
    return false;
  }

  if (!/^\d{10}$/.test(timestamp)) {
    return false;
  }

  const timestampNumber = Number(timestamp);

  if (!Number.isSafeInteger(timestampNumber)) {
    return false;
  }

  if (Math.abs(Math.floor(now / 1000) - timestampNumber) > toleranceSeconds) {
    return false;
  }

  if (!/^sha256=[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expected = "sha256=" + crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawPayload}`, "utf8")
    .digest("hex");

  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (suppliedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);
}

export function calculateRetryDelay(attempt) {
  const safeAttempt = Math.max(1, Math.min(Number(attempt) || 1, 10));
  return Math.min(3600, 30 * (2 ** (safeAttempt - 1)));
}