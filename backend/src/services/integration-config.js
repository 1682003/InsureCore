export function getIntegrationConfiguration() {
  return {
    payment: {
      provider: "synthetic_payment_gateway",
      enabled: true,
      mode: "mock"
    },
    notifications: {
      provider: "synthetic_notification_gateway",
      enabled: true,
      mode: "mock"
    },
    documents: {
      provider: "mock_metadata_storage",
      enabled: true,
      mode: "metadata_only"
    },
    webhooks: {
      provider: "synthetic_webhook_provider",
      enabled: Boolean(process.env.INSURECORE_WEBHOOK_SECRET),
      signatureAlgorithm: "HMAC-SHA256",
      timestampToleranceSeconds: 300
    }
  };
}