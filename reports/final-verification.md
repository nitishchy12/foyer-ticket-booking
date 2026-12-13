# Final verification

## Revisions and environment

On December 11, 2026 the baseline `98e3880` was cloned and independently exercised against a newly migrated PostgreSQL 16 database. The quality reviewer also ran the unchanged original tests at two historical commits. On December 13, after the UI and HTTP corrections, the final application and its tests at **`b0b1a5f`** were cloned with `git clone --no-local`. The final run used a new disposable PostgreSQL container, separate `event_test` and `event_e2e` databases, fresh installs from all three lockfiles and the committed Prisma migration. The test harnesses had no connection to the local application volume.

Host stack for the final run: Linux x86-64, Node 24.18.0, npm 11.16.0, PostgreSQL 16.16, Prisma 7.10.1, Playwright 1.66.0, Docker Engine 29.1.3 and Compose 5.3.1. The aggregate file retains the date, command exit codes, lockfile versions, coverage numerators and browser results from the final checkout. [Final run data](final-run.json)

| Suite | Reproduced baseline | Final | Failed / skipped in final run |
|---|---:|---:|---:|
| Backend, eight Jest suites | 92 | 94 | 0 / 0 |
| Frontend, five Vitest files | 19 | 21 | 0 / 0 |
| Chromium journeys | 5 | 7 | 0 / 0 |
| Standard combined | 116 | 122 | 0 / 0 |
| Additional synchronized inventory cases | 6 cases × 3 audit rounds | 6 cases × 1 final round | 0 / 0 |

The full final runs used no test retries. Playwright reported zero flaky tests. Historical red runs, deliberate mutation failures and setup-recovery failures are reported separately. Selected runs on a single named test intentionally omitted unrelated cases. The counts in the table use the full suites. [Historical TDD and mutation evidence](test-quality-audit.md)

| Coverage | Baseline statements / lines / branches / functions | Final statements / lines / branches / functions |
|---|---|---|
| API | 94.32% / 94.64% / 92.52% / 89.18% | 94.39% / 94.71% / 93.10% / 89.18% |
| Web | 92.88% / 93.27% / 91.13% / 88.23% | 92.72% / 93.49% / 91.48% / 88.46% |

## Reproduction from a clean checkout

Use Node 24 with Chromium available. The script below allocates its own PostgreSQL endpoint. Only the temporary database it creates is removed. For the build and test commands themselves, local execution matched the quality workflow. Package and image registries and a working Docker Engine are external dependencies.

```bash
set -eu
# From the repository root
checkout=$(mktemp -d)
git clone --no-local . "$checkout/foyer"
cd "$checkout/foyer"
git checkout --detach b0b1a5f
export POSTGRES_PASSWORD=$(openssl rand -hex 36)
export JWT_SECRET=$(openssl rand -hex 48)
db=$(docker run -d --rm --tmpfs /var/lib/postgresql/data -p 127.0.0.1::5432 \
  -e POSTGRES_DB=event_test -e POSTGRES_PASSWORD postgres:16-alpine)
trap 'docker stop "$db" >/dev/null' EXIT
until docker exec "$db" pg_isready -U postgres -d event_test >/dev/null; do sleep 1; done
docker exec "$db" createdb -U postgres event_e2e
port=$(docker port "$db" 5432/tcp | cut -d: -f2)
export DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@127.0.0.1:$port/event_test"
export E2E_DATABASE_URL="postgresql://postgres:$POSTGRES_PASSWORD@127.0.0.1:$port/event_e2e"

for pkg in apps/api apps/web e2e; do npm ci --prefix "$pkg"; done
for step in build migrate format lint typecheck coverage; do npm run "$step" --prefix apps/api; done
(cd apps/api && node_modules/.bin/jest --runInBand --testMatch '**/audit/inventory.audit.cjs' --verbose)
for step in format:check lint typecheck coverage build; do npm run "$step" --prefix apps/web; done
(cd e2e && npx --no-install playwright install --with-deps chromium)
npm test --prefix e2e
node e2e/compose-smoke.mjs --browser
```

The local Chromium binary and OS libraries were already installed. Both production builds, both format/lint/type checks, the migration, tests and Docker smoke exited 0. The seven real browser journeys include buyer and admin workflows, private authorization boundaries, sold-out behavior, mobile keyboard interaction, one confirmed purchase per dialog submission, and one capacity increase per dialog submission.

For startup recovery, an independently isolated Compose stack was launched with an invalid JWT secret. Startup exited 1. After recording a sentinel row and correcting the secret, startup exited 0. The original marker and six seeded events survived container replacement. The final production smoke additionally compared persistent account and receipt IDs, cancelled the booking after replacement, and verified the original seat count and interactive Swagger/compiled frontend in Chromium. [Infrastructure reproduction](infrastructure-audit.md)

## Audit and scope

On December 13 the full backend dependency audit exited 1 with 18 moderate package records. Backend production-only, web and E2E audits each exited 0 with zero reported findings. The [advisory analysis](security-audit.md) distinguishes five underlying advisories from packages inheriting them. Hosting, OS/image CVE coverage, disaster recovery and manual assistive-technology testing have no final verification here.

The original 14 screenshot files are retained from real browser capture. They illustrate the same interface. The latest behavioral evidence comes from the fresh tests and independent [browser review](frontend-audit.md). No public deployment, hosted CI success, candidate reflection, complete archive or final submission bundle is claimed.
