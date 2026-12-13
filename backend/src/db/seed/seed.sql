INSERT INTO tenants (
    id,
    tenant_code,
    name
)
VALUES (
    '10000000-0000-4000-8000-000000000001',
    'INSURECORE-DEMO',
    'InsureCore Demonstration Tenant'
)
ON CONFLICT (tenant_code) DO NOTHING;

INSERT INTO customers (
    id,
    tenant_id,
    customer_reference,
    full_name,
    email
)
VALUES
(
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'CUST-DEMO-001',
    'Demo Customer One',
    'customer1@example.test'
),
(
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'CUST-DEMO-002',
    'Demo Customer Two',
    'customer2@example.test'
),
(
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'CUST-DEMO-003',
    'Demo Customer Three',
    'customer3@example.test'
)
ON CONFLICT (tenant_id, customer_reference) DO NOTHING;

INSERT INTO insurance_products (
    id,
    tenant_id,
    product_code,
    name,
    category,
    description
)
VALUES
(
    '30000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'MOTOR-01',
    'Comprehensive Motor',
    'motor',
    'Synthetic motor insurance product.'
),
(
    '30000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'HEALTH-01',
    'Health Secure',
    'health',
    'Synthetic health insurance product.'
),
(
    '30000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'PROPERTY-01',
    'Home Protection',
    'property',
    'Synthetic property insurance product.'
),
(
    '30000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'TRAVEL-01',
    'Travel Shield',
    'travel',
    'Synthetic travel insurance product.'
)
ON CONFLICT (tenant_id, product_code) DO NOTHING;

INSERT INTO policies (
    id,
    tenant_id,
    policy_number,
    customer_id,
    product_id,
    status,
    premium_amount,
    coverage_amount,
    effective_from,
    effective_until
)
VALUES
(
    '40000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'IC-DEMO-1001',
    '20000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'active',
    12500,
    500000,
    '2026-07-01',
    '2027-06-30'
),
(
    '40000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'IC-DEMO-1002',
    '20000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000002',
    'active',
    8900,
    300000,
    '2026-08-16',
    '2027-08-15'
),
(
    '40000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'IC-DEMO-1003',
    '20000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000003',
    'pending',
    4200,
    800000,
    '2026-12-01',
    '2027-12-31'
)
ON CONFLICT (tenant_id, policy_number) DO NOTHING;

INSERT INTO claims (
    id,
    tenant_id,
    claim_number,
    policy_id,
    claim_type,
    requested_amount,
    status
)
VALUES
(
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'CL-DEMO-2001',
    '40000000-0000-4000-8000-000000000001',
    'vehicle_damage',
    45000,
    'under_review'
),
(
    '50000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'CL-DEMO-2002',
    '40000000-0000-4000-8000-000000000002',
    'medical_reimbursement',
    18000,
    'evidence_required'
),
(
    '50000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'CL-DEMO-2003',
    '40000000-0000-4000-8000-000000000003',
    'property_damage',
    62000,
    'submitted'
)
ON CONFLICT (tenant_id, claim_number) DO NOTHING;