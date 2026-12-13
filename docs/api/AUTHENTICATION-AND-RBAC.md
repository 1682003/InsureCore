# InsureCore API Domain and Authorization Matrix

## Roles

- policyholder
- agent
- underwriter
- claims_officer
- finance_officer
- admin

## Known authorization boundaries

| Domain | Known restriction |
|---|---|
| Authentication | Registration creates policyholder accounts; admin provisioning is privileged |
| Premium quote | policyholder, agent, underwriter, admin |
| Policy eligibility | underwriter, admin |
| Claim eligibility | claims_officer, underwriter, admin |
| Claim intake | policyholder ownership and customer linkage required |
| Claim transitions | claims_officer |
| Settlement | finance_officer |
| Integrations | Role restrictions are enforced by integration routes |
| Analytics | Service API key required at Python service boundary |

## Important limitations

This is a domain-level matrix based on the implemented project contract.
It is not a claim that every endpoint has been individually verified.
For exact endpoint permissions, inspect the route middleware and authorization
checks in the corresponding source file.

Administrators do not automatically receive claim workflow mutation rights
where the workflow implementation explicitly restricts the role.

## Authentication

- Access token: JWT bearer token.
- Refresh token: opaque token stored as a hash in the database.
- Refresh rotation and replay-family revocation are implemented.
- Logout revokes the session.
- Password hashing uses bcrypt.
- Authentication and authorization are separate controls.

## Service credentials

Python service-to-service endpoints use X-API-Key.
Never place service keys in frontend code, Postman shared environments,
public repositories, or committed documentation.
