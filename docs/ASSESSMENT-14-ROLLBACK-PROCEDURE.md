# Assessment 14 - Deployment Rollback

## Scope

Rollback applies only to the A14 Nginx reverse proxy.

It does not remove application containers, PostgreSQL, Redis,
Python services, or persistent volumes.

## Rollback

From E:\InsureCore:

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml stop proxy

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml rm -f proxy

## Expected behavior

- Nginx proxy is stopped and removed.
- Frontend remains available on port 13090.
- Backend remains available on port 14090.
- PostgreSQL remains running.
- Redis remains running.
- Premium Engine remains running.
- Claims Analytics remains running.
- PostgreSQL persistent volume remains untouched.

## Recovery

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml up -d --no-deps proxy

docker exec insurecore-a14-proxy nginx -t

Never use docker compose down -v.
Never remove Docker volumes.
Never remove the existing A09 application network.
