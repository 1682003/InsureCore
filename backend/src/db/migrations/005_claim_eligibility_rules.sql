-- Assessment 07: Claim event-date and exclusion eligibility.
-- Existing claims retain NULL event_date because their actual
-- historical incident date is not known. New API submissions
-- must provide an event date.

ALTER TABLE claims
    ADD COLUMN IF NOT EXISTS event_date DATE;

CREATE INDEX IF NOT EXISTS claims_tenant_event_date_idx
    ON claims(tenant_id, event_date);

CREATE TABLE IF NOT EXISTS policy_exclusions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    product_id UUID NOT NULL REFERENCES insurance_products(id),
    exclusion_code VARCHAR(50) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, product_id, exclusion_code)
);

CREATE INDEX IF NOT EXISTS policy_exclusions_lookup_idx
    ON policy_exclusions(tenant_id, product_id, active);

COMMENT ON COLUMN claims.event_date IS
    'Date of the insured incident. NULL is retained only for legacy records with unknown historical dates.';

COMMENT ON TABLE policy_exclusions IS
    'Synthetic product-level claim exclusions matched against claim_type. Not a complete insurance exclusion engine.';