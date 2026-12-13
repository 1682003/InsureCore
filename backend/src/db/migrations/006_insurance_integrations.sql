CREATE TABLE IF NOT EXISTS integration_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    provider VARCHAR(60) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    direction VARCHAR(20) NOT NULL
        CHECK (direction IN ('inbound', 'outbound')),
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'processing', 'succeeded', 'failed', 'ignored')),
    idempotency_key VARCHAR(200),
    external_reference VARCHAR(200),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    response_body JSONB,
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    next_retry_at TIMESTAMPTZ,
    last_error TEXT,
    request_id VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, provider, direction, idempotency_key)
);

CREATE INDEX IF NOT EXISTS integration_events_tenant_created_idx
    ON integration_events(tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS integration_events_retry_idx
    ON integration_events(status, next_retry_at)
    WHERE status = 'failed';

CREATE INDEX IF NOT EXISTS integration_events_provider_idx
    ON integration_events(tenant_id, provider, created_at DESC);

CREATE TABLE IF NOT EXISTS integration_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    owner_user_id UUID NOT NULL REFERENCES users(id),
    document_type VARCHAR(60) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
    storage_provider VARCHAR(60) NOT NULL DEFAULT 'mock_metadata',
    storage_reference VARCHAR(255) NOT NULL,
    checksum_sha256 VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS integration_documents_tenant_created_idx
    ON integration_documents(tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS integration_documents_owner_idx
    ON integration_documents(tenant_id, owner_user_id);

COMMENT ON TABLE integration_events IS
'Persistent synthetic integration event log. No external provider delivery is implied.';

COMMENT ON TABLE integration_documents IS
'Document metadata only. Binary content is not uploaded or stored by this adapter.';