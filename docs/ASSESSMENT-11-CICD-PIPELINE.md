# Assessment 11 - Insurance CI/CD Pipeline

## Objective

Implement an automated CI pipeline for the InsureCore insurance platform.

## Workflow

Location: `.github/workflows/ci.yml`

Triggers:
- Push to main and master.
- Push to assessment branches.
- Pull requests targeting main, master, or assessment branches.
- Manual workflow dispatch.

## Jobs

### 1. Frontend

- Node.js 24.
- npm ci.
- Frontend tests, when configured.
- Next.js production build.
- Build artifact upload.

### 2. Backend

- Node.js 24.
- PostgreSQL 16 isolated CI service.
- Redis 7 isolated CI service.
- npm ci.
- Database migration command.
- Backend automated tests.
- Database verification.
- Production dependency audit.

### 3. Premium Engine

- Python 3.12.
- Install requirements.
- pytest.

### 4. Claims Analytics

- Python 3.12.
- Install requirements.
- pytest.

### 5. Docker Build

Builds four images without publishing them:
- Backend.
- Frontend.
- Premium engine.
- Claims analytics.

### 6. Pipeline Summary

Aggregates required job outcomes and fails if a required job fails.

## Security

- GitHub token permissions are read-only.
- No production secrets are required.
- CI uses synthetic test credentials.
- PostgreSQL and Redis are isolated GitHub-hosted services.
- Dependency audit checks production Node dependencies.
- No Docker images are pushed to a registry.

## Branch Governance

The workflow executes on assessment branches, main, master and pull requests.

Actual branch protection and mandatory PR checks must be configured in the Git hosting platform separately.

## Reproducibility

- Node.js version: 24.
- Python version: 3.12.
- PostgreSQL: 16.
- Redis: 7.
- npm lockfiles are used with npm ci.

## Important Limitations

- A workflow file existing locally does not mean GitHub Actions has executed it.
- Remote CI execution requires a configured Git remote and a pushed branch.
- Branch protection requires hosting-side configuration.
- CI test success must be established using actual run results.
- Docker builds are not equivalent to deployment or production readiness.
- CI credentials are synthetic and must never be reused in production.

## Assessment Evidence

See `evidence/assessment-11/`.

## Rollback

The workflow can be reverted through a reviewed Git change. It does not automatically deploy or modify production infrastructure.
