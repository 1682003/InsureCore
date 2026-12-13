# Assessment 03 — Insurance Database Design and Implementation

## 1. Objective

Implement a PostgreSQL relational database for the InsureCore synthetic insurance platform.

The database provides persistent storage for tenants, customers, insurance products, quote requests, policies, claims and audit events.

## 2. Technology

- PostgreSQL 16
- SQL schema migrations
- UUID primary keys
- Foreign-key relationships
- CHECK constraints
- Unique constraints
- Database indexes
- Transactional migration execution
- Synthetic demonstration records

## 3. Core Schema

The initial migration is:

`backend/src/db/migrations/001_core_insurance_schema.sql`

Core tables:

| Table | Purpose |
|---|---|
| tenants | Tenant identification and status |
| customers | Tenant-associated customer records |
| insurance_products | Insurance product catalogue |
| quote_requests | Customer quotation requests |
| policies | Insurance policy records |
| claims | Insurance claim records |
| audit_events | Business audit events |

## 4. Data Integrity

The schema implements:

- UUID primary keys.
- Foreign keys between customers, products, quotes, policies and claims.
- Tenant-scoped unique customer references.
- Tenant-scoped unique product codes.
- Tenant-scoped unique policy numbers.
- Tenant-scoped unique claim numbers.
- Positive coverage and claim amount constraints.
- Non-negative premium and approved amount constraints.
- Policy effective-date validation.
- Controlled status values.
- Indexes for tenant, status, customer and policy lookups.

## 5. Database Security Extensions

Migration:

`002_identity_security.sql`

Additional tables:

- users
- auth_sessions
- auth_security_events

User roles are constrained to:

- policyholder
- agent
- underwriter
- claims_officer
- finance_officer
- admin

Migration:

`003_case_insensitive_user_email.sql`

Adds a tenant-scoped case-insensitive unique email index.

## 6. Subsequent Database Extensions

The initial database schema was extended by later assessments.

| Migration | Purpose |
|---|---|
| 004_claims_workflow.sql | Claim review metadata, settlement records and workflow idempotency |
| 005_claim_eligibility_rules.sql | Claim event dates and policy exclusions |
| 006_insurance_integrations.sql | Integration events and document metadata |

These migrations extend the original database and should not be confused with the original A03 implementation.

## 7. Migration Management

Migration runner:

`backend/src/db/migrate.js`

The runner:

1. Creates the schema_migrations tracking table if required.
2. Reads SQL migration files.
3. Sorts filenames alphabetically.
4. Checks whether each migration has already been applied.
5. Executes unapplied migrations inside transactions.
6. Records successfully applied migration versions.
7. Rolls back a failed migration transaction.

Already-applied migrations are skipped.

## 8. Synthetic Seed Data

Seed file:

`backend/src/db/seed/seed.sql`

Demonstration dataset:

- 1 tenant
- 3 customers
- 4 insurance products
- 3 policies
- 3 claims

The records use synthetic demonstration identities and example.test email addresses.

## 9. Database Verification

Verification script:

`backend/src/db/verify.js`

The script checks:

- Tenant count
- Customer count
- Product count
- Policy count
- Claim count
- Audit event count
- Migration count
- Basic policy and claim relationship integrity

Previously recorded verification:

- Tenants: 1
- Customers: 3
- Products: 4
- Policies: 3
- Claims: 3
- Orphan claims: 0
- Orphan policies: 0
- Applied migrations: 6

These values describe the previously recorded synthetic database verification, not a newly executed database check.

## 10. Limitations

- The seed dataset is synthetic.
- The initial verification script checks selected counts and relationships, not every possible integrity condition.
- Database-level row-level security has not been established by this assessment document.
- Tenant isolation must also be enforced by application queries and authorization.
- The database is a learning-project implementation, not a certified insurance production database.
- Backup restoration and disaster recovery require separate verification.

## 11. Assessment Result

The relational schema, migration framework, synthetic seed data and database verification implementation are documented.

Later assessments extend the schema for identity, claim workflow, eligibility and integrations.

No production insurance compliance or actuarial certification is claimed.
