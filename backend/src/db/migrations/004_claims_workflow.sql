ALTER TABLE claims
    ADD COLUMN IF NOT EXISTS submitted_by UUID REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS decision_reason TEXT,
    ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS closed_by UUID REFERENCES users(id);

CREATE TABLE IF NOT EXISTS claim_settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    claim_id UUID NOT NULL REFERENCES claims(id),
    amount NUMERIC(16,2) NOT NULL CHECK (amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    payment_reference VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'recorded'
        CHECK (status IN ('recorded', 'reversed')),
    settled_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, claim_id),
    UNIQUE (tenant_id, payment_reference)
);

CREATE TABLE IF NOT EXISTS claim_workflow_idempotency (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    idempotency_key VARCHAR(150) NOT NULL,
    operation VARCHAR(60) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    response_body JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS claim_settlements_tenant_created_idx
    ON claim_settlements(tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS claim_workflow_idempotency_created_idx
    ON claim_workflow_idempotency(created_at);

CREATE INDEX IF NOT EXISTS claims_tenant_customer_idx
    ON claims(tenant_id, policy_id, created_at DESC);

COMMENT ON TABLE claim_settlements IS
    'Synthetic settlement records; no external payment is initiated.';

COMMENT ON TABLE claim_workflow_idempotency IS
    'PostgreSQL-backed idempotency records for claim workflow operations.';
