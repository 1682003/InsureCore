# Assessment 09 - InsureCore Docker Insurance Stack

## Services

| Service | Container | Host access |
|---|---|---|
| Frontend | insurecore-a09-frontend | http://localhost:13090 |
| Backend | insurecore-a09-backend | http://localhost:14090 |
| Premium Engine | insurecore-a09-premium | Internal port 8000 |
| Claims Analytics | insurecore-a09-analytics | Internal port 8000 |
| Redis | insurecore-a09-redis | localhost:16390 |

## PostgreSQL

The existing `insurecore-postgres` container is reused through
the existing external Docker network `backend_default`.

The existing named volume `insurecore_postgres_data` is not
declared as a managed volume in this Compose project and is
not deleted, recreated, or reset.

## Redis

Redis uses a separate named volume:
`insurecore_a09_redis_data`.

## Security

- Backend and frontend host ports bind to loopback.
- Python services are internal-only.
- Backend-to-Python communication uses a service API key.
- Docker secrets are stored in ignored `.env.docker`.
- No credentials are committed intentionally.
- Services use health checks and restart policies.

## Start

    docker compose up -d --build

## Inspect

    docker compose ps
    docker compose logs --tail=100

## Stop only this project

    docker compose down

Do not use `docker compose down -v` for this project.

## Limitations

- Redis is provisioned as infrastructure; application-level
  job processing is not claimed unless separately implemented.
- PostgreSQL is an existing external service.
- The Python services use synthetic educational data.
- The insurance rates and rules are illustrative only.
- External payment, messaging, and insurer integrations remain mocked.
- This deployment is an educational Docker stack, not a
  production compliance certification.