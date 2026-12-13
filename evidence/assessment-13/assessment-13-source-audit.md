# A13 Source-Level API Audit

Generated: 2026-12-13 15:30:09 +05:30

## Express source inventory

- Route declarations detected: 36
- Nearby authentication references: 13
- Nearby authorization references: 16
- Nearby validation references: 16
- Nearby idempotency references: 2

## Python source inventory

- FastAPI endpoint decorators detected: 10
- Nearby API key references: 10
- Nearby response model references: 0
- Nearby validation references: 0

## OpenAPI

- Documented operations: 63
- Operations without explicit OpenAPI security declarations: 63

## Important interpretation

This is a source-level heuristic inventory.

A nearby middleware or schema reference does not prove that a route is securely protected.
A route can inherit authentication from a parent router or application middleware.
Conversely, a route declaration can be unprotected even if an unrelated security reference occurs nearby.

OpenAPI operations without explicit security may be public, inherit global security, or have incomplete documentation.
They require manual source inspection before classifying them as public or protected.

This audit does not claim that all request and response schemas have been fully documented.
It does not perform penetration testing.
It does not alter application runtime behavior.
