# Assessment 13 - Insurance API Documentation

## Objective

Create machine-readable and human-readable API documentation for
the InsureCore insurance platform.

## API components

1. Express REST backend.
2. Python premium engine.
3. Python claims analytics service.

## Deliverables

- OpenAPI 3.1 specifications.
- Express endpoint inventory.
- Postman API collection.
- Authentication documentation.
- Role-based authorization matrix.
- Error-handling documentation.
- Automated structural validation.

## Authentication

The platform uses JWT bearer access tokens and opaque refresh tokens.
Refresh tokens are rotated and stored as hashes in the database.

## Authorization

Authorization is enforced through backend middleware and workflow-specific
role checks. The domain matrix describes known restrictions but is not
a substitute for checking every endpoint.

## Claims workflow

The documented workflow includes claim intake, review, evidence-required,
approval, rejection, closure and settlement operations where implemented.

Settlement is a synthetic database operation. It does not move actual money.

## Python services

The premium engine exposes premium quote and eligibility operations.
The claims analytics service exposes claims summary and breakdown operations.

Service API keys must remain server-side.

## Validation

The generator extracts Express route declarations from source files.
Automated tests validate generated JSON, OpenAPI version, endpoint inventory,
and Postman collection consistency.

## Limitations

- Generic response descriptions are not full response schemas.
- Mount resolution may require manual review.
- Route-level RBAC must be checked against source middleware.
- Service endpoints must be confirmed against current Python source.
- No external insurer or payment provider is represented as connected.
- Documentation generation does not prove runtime availability.
