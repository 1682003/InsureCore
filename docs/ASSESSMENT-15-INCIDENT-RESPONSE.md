# Assessment 15 — Incident Response and Recovery Simulation

## 1. Objective

Demonstrate controlled service outage detection, recovery and infrastructure preservation using an isolated temporary frontend container.

This was a local learning-project incident simulation, not a production outage.

## 2. Simulation Environment

The simulation used:

- Existing InsureCore frontend image.
- A temporary isolated Docker container.
- Dedicated host port 13115.
- HTTP health verification.
- Docker container state inspection.
- Docker logs for evidence.

The original application infrastructure was not intentionally stopped.

## 3. Protected Infrastructure

The following containers were verified running:

| Container | Expected state | Recorded result |
|---|---|---|
| insurecore-a09-frontend | running | PASS |
| insurecore-a09-backend | running | PASS |
| insurecore-a09-premium | running | PASS |
| insurecore-a09-analytics | running | PASS |
| insurecore-a09-redis | running | PASS |
| insurecore-postgres | running | PASS |
| insurecore-a14-proxy | running | PASS |

Persistent PostgreSQL volume:

`insurecore_postgres_data`

Recorded result: PRESERVED.

## 4. Incident Simulation Procedure

The controlled exercise followed these stages:

1. Verify the source frontend image.
2. Verify the temporary host port.
3. Record the existing infrastructure baseline.
4. Start the isolated temporary frontend.
5. Verify its initial HTTP response.
6. Stop only the temporary container.
7. Verify HTTP failure and exited container state.
8. Restart the temporary container.
9. Verify HTTP recovery.
10. Capture Docker logs.
11. Verify protected infrastructure and PostgreSQL storage.
12. Remove only the temporary drill container.

## 5. Recorded Results

| Test | Result |
|---|---|
| Initial temporary frontend HTTP | 200 |
| Controlled outage | Successful |
| Outage detection | Successful |
| Container state during outage | exited |
| Recovery HTTP | 200 |
| Docker log capture | Completed |
| Protected containers | 7/7 running |
| PostgreSQL volume | Preserved |
| Temporary drill container | Removed |

## 6. Evidence

Evidence directory:

`evidence/assessment-15/`

Recorded files:

- `assessment-15-final-verification.txt`
- `incident-timeline.json`
- `incident-container-logs.txt`
- `incident-failure-logs.txt`
- `infrastructure-preservation.json`

The incident timeline records nine stages, including preflight, baseline verification, controlled outage, detection, recovery, evidence capture and cleanup.

## 7. Infrastructure Safety

The exercise was isolated from the protected application containers.

The following destructive actions were not performed:

- No PostgreSQL volume deletion.
- No database reset.
- No database recreation.
- No protected application container removal.
- No production service outage.
- No real claim or payment transaction interruption.

Only the temporary A15 drill container was removed.

## 8. Limitations

This exercise verifies a controlled local container recovery scenario only.

It does not establish:

- Automated production failover.
- Database backup restoration.
- Disaster recovery certification.
- Formal recovery time objective (RTO).
- Formal recovery point objective (RPO).
- High availability.
- Cloud infrastructure resilience.
- Production incident response readiness.

The exercise also does not demonstrate recovery from database corruption or permanent storage failure.

## 9. Assessment Result

PASS — Controlled incident detection and recovery verified.

Initial HTTP availability, controlled outage detection, service restart, HTTP recovery and preservation of the seven protected containers were recorded.

No production reliability or disaster recovery certification is claimed.
