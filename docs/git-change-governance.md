# Git Change Governance

## Branch model
main is the stable integration branch.
Feature, fix, assessment and hotfix branches isolate changes.

## Change lifecycle
Issue -> Branch -> Implementation -> Tests -> Pull request ->
Review -> CI -> Merge -> Release.

## Mandatory review areas
1. Functional correctness.
2. Authentication and authorization.
3. Tenant isolation.
4. Database and migration safety.
5. Idempotency.
6. Error handling and logging.
7. Automated tests.
8. Documentation.

## Protected branch policy
Recommended main branch rules:
- Require pull requests.
- Require independent approval where available.
- Require successful CI checks.
- Require conversation resolution.
- Block force pushes.
- Block branch deletion.
- Restrict direct pushes.

These settings must be activated in the hosting platform.
A local document or CODEOWNERS file does not enforce protection.

## Single-maintainer limitation
Record the absence of independent reviewers honestly.
Never represent self-review as independent approval.

## Audit trail
Retain issue, branch, commit, pull request, review, CI and release records.
