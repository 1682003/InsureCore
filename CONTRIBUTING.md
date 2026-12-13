# InsureCore Contribution Guidelines

## Project principles
InsureCore is an educational insurance platform using synthetic data.
Changes must preserve data integrity, authorization, tenant isolation,
auditability and documented limitations.

## Branch strategy
- main: stable integration branch
- feature/<issue>-<description>: new functionality
- fix/<issue>-<description>: defect corrections
- assessment/<number>-<description>: assessment work
- hotfix/<description>: urgent fixes

Never develop directly on main.

## Required workflow
1. Identify or create an issue.
2. Create a dedicated branch.
3. Implement a focused change.
4. Add or update automated tests.
5. Run relevant test suites.
6. Review security and migration impact.
7. Update documentation.
8. Open a pull request.
9. Obtain independent review where available.
10. Merge only after required checks pass.

## Commit conventions
- feat: new functionality
- fix: defect correction
- test: automated test changes
- docs: documentation
- security: security improvement
- refactor: internal restructuring

Use descriptive messages and issue references.

## Database changes
Every schema change requires a numbered migration, integrity checks,
tenant-isolation review, migration validation and recovery considerations.

Never use destructive database cleanup as a migration strategy.

## Security
Never commit credentials, tokens, private keys or production data.
Enforce authorization server-side.
Use synthetic test data.

## Pull requests
Describe the problem, implementation, test results, migration impact,
security review, risks and known limitations.

Independent review must not be falsely represented as self-approval.
