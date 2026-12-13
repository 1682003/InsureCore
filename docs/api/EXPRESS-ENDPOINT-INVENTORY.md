# InsureCore Express API Inventory

Generated: 2026-12-13T09:55:53.238Z

Total discovered route declarations: 63

| # | Method | Path | Source | Mount resolved |
|---:|---|---|---|---|
| 1 | GET | `/api/v1` | `backend/src/routes/index.js` | Yes |
| 2 | POST | `/api/v1/auth/login` | `backend/src/routes/auth.routes.js` | Yes |
| 3 | POST | `/api/v1/auth/logout` | `backend/src/routes/auth.routes.js` | Yes |
| 4 | GET | `/api/v1/auth/me` | `backend/src/routes/auth.routes.js` | Yes |
| 5 | POST | `/api/v1/auth/refresh` | `backend/src/routes/auth.routes.js` | Yes |
| 6 | POST | `/api/v1/auth/register` | `backend/src/routes/auth.routes.js` | Yes |
| 7 | POST | `/api/v1/auth/users` | `backend/src/routes/auth.routes.js` | Yes |
| 8 | GET | `/api/v1/claims` | `backend/src/routes/claim.routes.js` | Yes |
| 9 | GET | `/api/v1/claims/:claimNumber` | `backend/src/routes/claim.routes.js` | Yes |
| 10 | GET | `/api/v1/claims/workflow` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 11 | POST | `/api/v1/claims/workflow` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 12 | GET | `/api/v1/claims/workflow/:claimNumber` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 13 | POST | `/api/v1/claims/workflow/:claimNumber/settlement` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 14 | PATCH | `/api/v1/claims/workflow/:claimNumber/transition` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 15 | GET | `/api/v1/health/live` | `backend/src/routes/health.routes.js` | Yes |
| 16 | GET | `/api/v1/health/ready` | `backend/src/routes/health.routes.js` | Yes |
| 17 | GET | `/api/v1/integrations/documents` | `backend/src/routes/integrations.routes.js` | Yes |
| 18 | POST | `/api/v1/integrations/documents` | `backend/src/routes/integrations.routes.js` | Yes |
| 19 | GET | `/api/v1/integrations/events` | `backend/src/routes/integrations.routes.js` | Yes |
| 20 | POST | `/api/v1/integrations/events/:eventId/retry` | `backend/src/routes/integrations.routes.js` | Yes |
| 21 | POST | `/api/v1/integrations/notifications` | `backend/src/routes/integrations.routes.js` | Yes |
| 22 | POST | `/api/v1/integrations/payments` | `backend/src/routes/integrations.routes.js` | Yes |
| 23 | GET | `/api/v1/integrations/status` | `backend/src/routes/integrations.routes.js` | Yes |
| 24 | POST | `/api/v1/integrations/webhooks/:provider` | `backend/src/routes/integrations.routes.js` | Yes |
| 25 | GET | `/api/v1/policies` | `backend/src/routes/policy.routes.js` | Yes |
| 26 | GET | `/api/v1/policies/:policyNumber` | `backend/src/routes/policy.routes.js` | Yes |
| 27 | POST | `/api/v1/premium/eligibility/claim` | `backend/src/routes/premium.routes.js` | Yes |
| 28 | POST | `/api/v1/premium/eligibility/policy` | `backend/src/routes/premium.routes.js` | Yes |
| 29 | POST | `/api/v1/premium/quote` | `backend/src/routes/premium.routes.js` | Yes |
| 30 | GET | `/api/v1/products` | `backend/src/routes/product.routes.js` | Yes |
| 31 | GET | `/api/v1/products/:code` | `backend/src/routes/product.routes.js` | Yes |
| 32 | POST | `/api/v1/quotes` | `backend/src/routes/quote.routes.js` | Yes |
| 33 | POST | `/auth/login` | `backend/src/routes/auth.routes.js` | Yes |
| 34 | POST | `/auth/logout` | `backend/src/routes/auth.routes.js` | Yes |
| 35 | GET | `/auth/me` | `backend/src/routes/auth.routes.js` | Yes |
| 36 | POST | `/auth/refresh` | `backend/src/routes/auth.routes.js` | Yes |
| 37 | POST | `/auth/register` | `backend/src/routes/auth.routes.js` | Yes |
| 38 | POST | `/auth/users` | `backend/src/routes/auth.routes.js` | Yes |
| 39 | GET | `/claims` | `backend/src/routes/claim.routes.js` | Yes |
| 40 | GET | `/claims/:claimNumber` | `backend/src/routes/claim.routes.js` | Yes |
| 41 | GET | `/claims/workflow` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 42 | POST | `/claims/workflow` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 43 | GET | `/claims/workflow/:claimNumber` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 44 | POST | `/claims/workflow/:claimNumber/settlement` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 45 | PATCH | `/claims/workflow/:claimNumber/transition` | `backend/src/routes/claim-workflow.routes.js` | Yes |
| 46 | GET | `/health/live` | `backend/src/routes/health.routes.js` | Yes |
| 47 | GET | `/health/ready` | `backend/src/routes/health.routes.js` | Yes |
| 48 | GET | `/integrations/documents` | `backend/src/routes/integrations.routes.js` | Yes |
| 49 | POST | `/integrations/documents` | `backend/src/routes/integrations.routes.js` | Yes |
| 50 | GET | `/integrations/events` | `backend/src/routes/integrations.routes.js` | Yes |
| 51 | POST | `/integrations/events/:eventId/retry` | `backend/src/routes/integrations.routes.js` | Yes |
| 52 | POST | `/integrations/notifications` | `backend/src/routes/integrations.routes.js` | Yes |
| 53 | POST | `/integrations/payments` | `backend/src/routes/integrations.routes.js` | Yes |
| 54 | GET | `/integrations/status` | `backend/src/routes/integrations.routes.js` | Yes |
| 55 | POST | `/integrations/webhooks/:provider` | `backend/src/routes/integrations.routes.js` | Yes |
| 56 | GET | `/policies` | `backend/src/routes/policy.routes.js` | Yes |
| 57 | GET | `/policies/:policyNumber` | `backend/src/routes/policy.routes.js` | Yes |
| 58 | POST | `/premium/eligibility/claim` | `backend/src/routes/premium.routes.js` | Yes |
| 59 | POST | `/premium/eligibility/policy` | `backend/src/routes/premium.routes.js` | Yes |
| 60 | POST | `/premium/quote` | `backend/src/routes/premium.routes.js` | Yes |
| 61 | GET | `/products` | `backend/src/routes/product.routes.js` | Yes |
| 62 | GET | `/products/:code` | `backend/src/routes/product.routes.js` | Yes |
| 63 | POST | `/quotes` | `backend/src/routes/quote.routes.js` | Yes |

## Verification notes

- Inventory is generated from route declarations.
- Mount prefixes are resolved from discovered imports and router.use calls.
- Entries marked Needs review must be checked against app mounting.
- This inventory does not prove route runtime availability.
- It does not infer authentication or role restrictions from route declarations.