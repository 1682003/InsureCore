# Assessment 14 - Insurance Deployment

## Architecture

The deployment adds an Nginx reverse proxy in front of the existing
InsureCore frontend and Express backend.

Traffic:

- Browser -> Nginx -> Next.js frontend
- Browser -> Nginx -> Express API
- Express -> Premium Engine
- Express -> Claims Analytics
- Existing services retain their original Compose configuration.

## Local access

Reverse proxy:

http://127.0.0.1:13080

Frontend:

http://127.0.0.1:13090

Backend:

http://127.0.0.1:14090

Proxy health:

http://127.0.0.1:13080/nginx-health

Backend live health through proxy:

http://127.0.0.1:13080/api/v1/health/live

## Deployment

The deployment overlay is:

deployment/docker-compose.proxy.yml

The existing root docker-compose.yml is not replaced.

Start the proxy:

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml up -d proxy

Validate the proxy:

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml exec proxy nginx -t

Inspect proxy:

docker compose --env-file .env.docker -f docker-compose.yml -f deployment/docker-compose.proxy.yml ps proxy

## Security

- Proxy binds only to localhost.
- Backend and frontend existing published ports are not modified.
- API request rate limiting is enabled at the proxy.
- Security response headers are configured.
- Docker configuration is kept separate from the existing base Compose file.
- Existing environment files and secrets are not overwritten.

## Limitations

- This is a local deployment, not a public internet deployment.
- TLS certificates and HTTPS termination are not configured.
- Nginx rate limiting is an additional layer, not a replacement for application rate limits.
- No production domain or cloud infrastructure is configured.
- No claim of production security certification is made.
