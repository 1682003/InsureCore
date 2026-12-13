CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended', 'inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    customer_reference VARCHAR(60) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(25),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'blocked')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, customer_reference),
    UNIQUE (tenant_id, email)
);

CREATE TABLE IF NOT EXISTS insurance_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    product_code VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(30) NOT NULL
        CHECK (category IN ('motor', 'health', 'property', 'travel')),
    description TEXT,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, product_code)
);

CREATE TABLE IF NOT EXISTS quote_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    customer_id UUID NOT NULL REFERENCES customers(id),
    product_id UUID NOT NULL REFERENCES insurance_products(id),
    requested_coverage NUMERIC(16,2) NOT NULL
        CHECK (requested_coverage > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL DEFAULT 'received'
        CHECK (status IN (
            'received',
            'under_review',
            'approved',
            'rejected',
            'expired'
        )),
    idempotency_key VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    policy_number VARCHAR(60) NOT NULL,
    customer_id UUID NOT NULL REFERENCES customers(id),
    product_id UUID NOT NULL REFERENCES insurance_products(id),
    quote_request_id UUID REFERENCES quote_requests(id),
    status VARCHAR(25) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'active',
            'expired',
            'cancelled',
            'suspended'
        )),
    premium_amount NUMERIC(16,2) NOT NULL
        CHECK (premium_amount >= 0),
    coverage_amount NUMERIC(16,2) NOT NULL
        CHECK (coverage_amount > 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    effective_from DATE NOT NULL,
    effective_until DATE NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (effective_until >= effective_from),
    UNIQUE (tenant_id, policy_number)
);

CREATE TABLE IF NOT EXISTS claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    claim_number VARCHAR(60) NOT NULL,
    policy_id UUID NOT NULL REFERENCES policies(id),
    claim_type VARCHAR(50) NOT NULL,
    description TEXT,
    requested_amount NUMERIC(16,2) NOT NULL
        CHECK (requested_amount > 0),
    approved_amount NUMERIC(16,2)
        CHECK (approved_amount IS NULL OR approved_amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (status IN (
            'submitted',
            'under_review',
            'evidence_required',
            'approved',
            'rejected',
            'settled',
            'closed'
        )),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, claim_number)
);

CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    actor_id UUID,
    entity_type VARCHAR(60) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(80) NOT NULL,
    request_id VARCHAR(100),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS customers_tenant_idx
    ON customers(tenant_id);

CREATE INDEX IF NOT EXISTS products_tenant_active_idx
    ON insurance_products(tenant_id, active);

CREATE INDEX IF NOT EXISTS quote_requests_customer_idx
    ON quote_requests(tenant_id, customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS policies_customer_idx
    ON policies(tenant_id, customer_id);

CREATE INDEX IF NOT EXISTS policies_status_idx
    ON policies(tenant_id, status);

CREATE INDEX IF NOT EXISTS policies_expiry_idx
    ON policies(effective_until);

CREATE INDEX IF NOT EXISTS claims_policy_idx
    ON claims(tenant_id, policy_id);

CREATE INDEX IF NOT EXISTS claims_status_idx
    ON claims(tenant_id, status);

CREATE INDEX IF NOT EXISTS claims_created_idx
    ON claims(created_at DESC);

CREATE INDEX IF NOT EXISTS audit_events_entity_idx
    ON audit_events(tenant_id, entity_type, entity_id);

CREATE INDEX IF NOT EXISTS audit_events_created_idx
    ON audit_events(tenant_id, created_at DESC);