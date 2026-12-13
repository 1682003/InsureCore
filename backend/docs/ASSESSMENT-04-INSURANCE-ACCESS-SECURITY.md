# Assessment 04 - Insurance Access Security

## Implemented controls

- bcrypt password hashing with work factor 12.
- Password input limited to bcrypt's 72 UTF-8 byte limit.
- JWT access tokens with a 15-minute lifetime.
- HS256 signature verification with issuer and audience validation.
- Opaque refresh tokens generated using cryptographic randomness.
- SHA-256 refresh-token hashes stored in PostgreSQL.
- Refresh-token rotation and family-level reuse detection.
- Database-backed session validation on authenticated requests.
- Session-family revocation on logout and refresh-token replay.
- Six controlled roles.
- Public registration restricted to policyholder.
- Administrator-only account provisioning.
- Tenant-scoped user lookup and account provisioning.
- Authenticated policy and claim fixture endpoints.
- Authentication request rate limiting.
- Login failure counters and temporary account lock.
- Authentication security event records.
- Case-insensitive unique email constraint per tenant.
- Transactional first-administrator bootstrap with advisory locking.
- Request validation using Zod.
- Synthetic accounts and data only.

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/v1/auth/register | Public |
| POST | /api/v1/auth/login | Public |
| POST | /api/v1/auth/refresh | Refresh token |
| POST | /api/v1/auth/logout | Authenticated |
| GET | /api/v1/auth/me | Authenticated |
| POST | /api/v1/auth/users | Admin only |
| GET | /api/v1/policies | Authenticated |
| GET | /api/v1/policies/:policyNumber | Authenticated |
| GET | /api/v1/claims | Authenticated |
| GET | /api/v1/claims/:claimNumber | Authenticated |
| GET | /api/v1/products | Public catalog |
| GET | /api/v1/products/:code | Public catalog |
| POST | /api/v1/quotes | Public quote request |

## Roles

- policyholder
- agent
- underwriter
- claims_officer
- finance_officer
- admin

The internal role slugs `agent` and `admin` represent insurance agent and administrator.

## Local administrator provisioning

Set these environment variables in the current PowerShell session:

- BOOTSTRAP_ADMIN_EMAIL
- BOOTSTRAP_ADMIN_PASSWORD
- BOOTSTRAP_ADMIN_TENANT

Then run:

npm run auth:bootstrap-admin

The bootstrap operation is transactional, serialized per tenant, and refuses to create a second administrator or promote an existing account.

## Important data isolation limitation

Policy and claim endpoints currently use shared synthetic in-memory fixtures.

Authentication is enforced, but these fixture records are not yet individually tenant-owned database records. The current fixture endpoints must not be represented as production-grade tenant-isolated policy or claims storage.

Database-backed resource queries must include tenant predicates and resource-level authorization before real customer data is introduced.

The public product catalog contains non-sensitive demo product information.

## Rate limiting limitation

The authentication rate limiter currently uses the default in-memory store. It is suitable for a single-process educational environment, not coordinated multi-instance production deployment.

A shared Redis-backed rate-limit store is a future improvement.

## Security limitations

- Access tokens are bearer tokens; secure client-side storage is required.
- MFA is not implemented.
- Password reset and email verification are not implemented.
- Account lockout is basic and should be supplemented with IP/device abuse controls in production.
- JWT signing uses a single symmetric key; production key rotation and managed secret storage are required.
- CORS is not a substitute for authorization.
- This is an educational synthetic-data project, not a certified production insurance security system.

## Verification

Run from the backend directory:

npm test
npm audit
npm run check
npm run db:migrate
npm run db:verify

The security migration adds a case-insensitive unique index for user emails within each tenant.