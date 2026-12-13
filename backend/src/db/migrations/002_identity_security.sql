CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    customer_id UUID REFERENCES customers(id),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL
        CHECK (role IN (
            'policyholder',
            'agent',
            'underwriter',
            'claims_officer',
            'finance_officer',
            'admin'
        )),
    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'locked')),
    failed_login_attempts INTEGER NOT NULL DEFAULT 0
        CHECK (failed_login_attempts >= 0),
    locked_until TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, email),
    UNIQUE (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS auth_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    replaced_by UUID REFERENCES auth_sessions(id),
    user_agent VARCHAR(500),
    ip_address VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (family_id, id)
);

CREATE INDEX IF NOT EXISTS users_tenant_email_idx
    ON users(tenant_id, LOWER(email));

CREATE INDEX IF NOT EXISTS users_tenant_role_idx
    ON users(tenant_id, role, status);

CREATE INDEX IF NOT EXISTS auth_sessions_user_idx
    ON auth_sessions(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_sessions_family_idx
    ON auth_sessions(family_id);

CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx
    ON auth_sessions(expires_at);

CREATE INDEX IF NOT EXISTS auth_sessions_active_idx
    ON auth_sessions(user_id, expires_at)
    WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS auth_security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id),
    user_id UUID REFERENCES users(id),
    event_type VARCHAR(60) NOT NULL,
    ip_address VARCHAR(100),
    request_id VARCHAR(100),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_security_events_tenant_idx
    ON auth_security_events(tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_security_events_user_idx
    ON auth_security_events(user_id, created_at DESC);