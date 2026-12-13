# Database Migration Review Checklist

## Design
- [ ] Unique sequential migration identifier.
- [ ] Purpose and affected tables documented.
- [ ] Existing data considered.
- [ ] Tenant isolation preserved.
- [ ] Foreign keys and indexes reviewed.
- [ ] Concurrent operations considered.

## Safety
- [ ] No accidental destructive operation.
- [ ] Locking and downtime risks considered.
- [ ] Defaults and nullability reviewed.
- [ ] Backfill behavior deterministic.
- [ ] Sensitive data excluded from fixtures.
- [ ] Recovery strategy documented.

## Validation
- [ ] Fresh database migration tested.
- [ ] Existing database upgrade tested.
- [ ] Constraints verified.
- [ ] Application tests passed.
- [ ] Migration ordering verified.

## Rollback
Document whether rollback is safe.
If data loss is possible, prefer a reviewed forward-fix strategy.

## Review record
Author:
Reviewer:
Issue:
Pull request:
Migration:
Evidence:
