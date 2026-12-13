# Docker and CI audit

The infrastructure reviewer used a fresh local clone of `7c74842`, Docker Engine 29.1.3 and Compose 5.3.1 on December 13, 2026 (IST). A randomly named Compose project, generated secrets, a random loopback port and a new PostgreSQL volume isolated this experiment from the application and other tests. The [final verification](final-verification.md) covers the complete suite on the final application revision.

## Runtime and startup recovery

The API build installed its committed lockfile, generated Prisma, compiled TypeScript and pruned development dependencies. The runtime copies the application, client, migration and Prisma config, OpenAPI spec and pruned modules. The web runtime serves the Vite production build. The context allowlist excludes local environment files, dependency directories, reports and screenshots. The API uses a private network port, the database uses a private network port, and ingress publishes only on loopback. [API Dockerfile, lines 5–23](../apps/api/Dockerfile#L5) · [web Dockerfile, lines 3–12](../apps/web/Dockerfile#L3) · [context allowlist](../.dockerignore) · [Compose, lines 25–47](../compose.yaml#L25)

**OPS-01 · verified recovery.** A short JWT secret causes configuration validation to fail. The API should exit before accepting requests, and a corrected configuration should restore service without rebuilding the database. The experiment inspected the dependency startup result, inserted a marker into its disposable database, corrected only the secret and checked the same row. This tests an application configuration failure after initialization. The application starts by applying its migration, so readiness alone does not establish that a backup could restore a lost database. [Configuration validation, line 10](../apps/api/src/config.ts#L10) · [migration before startup, line 23](../apps/api/Dockerfile#L23)

| Observed check | Result |
|---|---|
| Clean-clone Compose build / invalid secret startup / corrected startup | Exit 0 / expected exit 1 with API process exit 1 / exit 0 |
| Ingress requests for the SPA, liveness, readiness, Swagger and OpenAPI | All five returned HTTP 200 |
| Effective runtime and publication | API UID 1000. Nginx root master with nginx-user workers. All three containers healthy. Only the Nginx 8080 binding had a host port, on 127.0.0.1. |
| Fresh database and restart | One finished migration, marker ID 7 after corrected startup. Recreating all three containers preserved ID 7 and all six demo events. |
| API runtime file assertions / project cleanup | Exit 0 / exit 0. Jest, host environment file, Git metadata and prompt archive absent at inspected paths. |

Reproduction from the repository root, in Bash on a host with Docker, curl, Git and OpenSSL:

```bash
set -eu
scratch=$(mktemp -d)
git clone --quiet --no-local . "$scratch/checkout"
cd "$scratch/checkout"
project="foyer-infra-$(openssl rand -hex 6)"
export POSTGRES_PASSWORD=$(openssl rand -hex 32)
export JWT_SECRET=invalid WEB_PORT=0
dc() { docker compose --env-file /dev/null -p "$project" -f compose.yaml "$@"; }
trap 'dc down --volumes --rmi local --remove-orphans' EXIT

dc build
if dc up -d --wait --wait-timeout 55; then exit 1; fi
dc exec -T db psql -U organiser -d tickets -v ON_ERROR_STOP=1 \
  -c 'CREATE TABLE review_marker(id integer primary key); INSERT INTO review_marker VALUES (7)'
export JWT_SECRET=$(openssl rand -hex 48)
dc up -d --wait --wait-timeout 150
base="http://$(dc port web 8080)"
for route in / /health /ready /docs/ /openapi.yaml; do
  curl -fsS -o /dev/null -w '%{http_code}\n' "$base$route"
done
dc exec -T api id -u
dc exec -T web sh -c 'ps -o user,comm | head -8'
dc exec -T db psql -U organiser -d tickets -Atc \
  'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL'
dc exec -T api npm run seed -- --demo
dc down
dc up -d --wait --wait-timeout 160
dc exec -T db psql -U organiser -d tickets -Atc \
  'SELECT (SELECT id FROM review_marker), count(*) FROM "Event"'
dc exec -T api sh -c 'test ! -d .git && test ! -e /app/.env && test ! -e /app/docs/ai-usage && test ! -e node_modules/jest'
```

Only the unique disposable project is removed by the cleanup trap. Normal project shutdown uses `docker compose down` to retain the named volume. A separate production smoke test exercises private administrator provisioning, registration, a real booking retained across replacement, cancellation, the compiled SPA in Chromium and interactive Swagger. The harness compares persistent IDs and restored seat counts. [Container smoke test](../e2e/compose-smoke.mjs#L85)

## CI behavior and remaining limits

The push/PR workflow grants repository contents read access, masks generated credentials, creates a dedicated local PostgreSQL instance and creates a separate browser database. The readiness loop has a bounded wait followed by an actual database creation command. Each package installs via `npm ci`. API format, lint, types, migrations, build and coverage, frontend equivalents, browser journeys and the production container smoke check run in one job. Failed mandatory commands fail the job. The final upload uses `if: always()` to retain available evidence after a failure. The Jest and Vitest configs report coverage without encoding a numeric pass threshold. The expanded brief sets meaningful coverage targets, which are compared with the measured results. [Workflow, lines 3–78](../.github/workflows/quality.yml#L3) · [Jest settings](../apps/api/jest.config.cjs) · [Vitest settings](../apps/web/vitest.config.ts)

**OPS-02 · P3 · build provenance.** Inspect `FROM` and `image:` in the two Dockerfiles and Compose line 3. An exact historical rebuild would require identical base image contents. The current tags allow security and maintenance updates, and the API build also installs OpenSSL from an apt repository. Repeat startup and dependency installation passed for this run. Exact byte-for-byte rebuilds across future registry updates are unverified. For a production release with that requirement, record deployed image digests and pin base images as part of a controlled update process. Confidence is high in the source-level observation.

**OPS-03 · verification boundary.** The local checks establish build, HTTP and database behavior on this host. No hosted Actions run, public HTTPS deployment, provider failover or backup restoration was exercised. The optional hosted CI step requires an authorized push and verification of its run. For public hosting, review the local deployment's privileges and ingress assumptions in the [security audit](security-audit.md).
