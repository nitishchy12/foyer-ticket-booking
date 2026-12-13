# Final execution

Application and ordinary tests were verified at **`52fd71dbd5fdf5db6b1efff66bb02d4b6b9e87c9`** on December 13, 2026. This run started in a new local clone created with `git clone --no-local --branch l5-final-audit`. All three lockfiles were installed into empty package directories. The API suite used an exclusive loopback PostgreSQL 16.16 container and an `event_test` database that had been upgraded from the initial schema. Playwright created its own empty schema in `event_e2e`. The production smoke used a separate fresh Compose project and volume. Node 24.18.0, npm 11.16.0, Prisma 7.10.1 and Playwright 1.66.0 were used on Linux x86-64.

**132 standard tests passed: 99 backend, 26 frontend and seven Chromium journeys.** Zero standard failures, skips or retries; Playwright recorded zero flaky cases. Separately 30 simulated contract cases, six synchronized inventory tests and three transaction/recovery tests passed. The Firefox/WebKit repeats, red runs, mutation experiments and load requests are counted separately.

| Final suite | Passed / executed | Runner time |
|---|---:|---:|
| Jest API, nine files | 99/99 | 9.420 s |
| Vitest web, five files | 26/26 | 5.690 s |
| Chromium | 7/7 | 19.2 s |
| Independent functional cases | 30/30 | 2.696 s |
| Synchronized PostgreSQL inventory | 6/6 | 3.049 s |
| PostgreSQL transaction interruption and recovery | 3/3 | 8.685 s |

| Coverage | Statements | Lines | Branches | Functions |
|---|---:|---:|---:|---:|
| Backend | 94.18% | 94.49% | 91.66% | 89.18% |
| Frontend | 93.54% | 94.25% | 94.42% | 89.71% |

## Commands and durations

Elapsed wall time in the next table includes npm startup and setup hooks. Package installs and independent web checks overlapped. The reproduction recipe shows how to create and dispose of isolated test databases and generate credentials. Use the final code revision above. [Isolation recipe](../final-verification.md#reproduction-from-a-clean-checkout)

| Working directory | Command | Exit | Elapsed |
|---|---|---:|---:|
| apps/api | `npm ci` | 0 | 8.090 s |
| apps/web | `npm ci` | 0 | 5.081 s |
| e2e | `npm ci` | 0 | 0.995 s |
| apps/api | `npm run build` | 0 | 4.684 s |
| apps/api | `npm run migrate` | 0 | 1.757 s |
| apps/api | `npm run format` | 0 | 1.333 s |
| apps/api | `npm run lint` | 0 | 2.084 s |
| apps/api | `npm run typecheck` | 0 | 4.556 s |
| apps/api | `npm run coverage` | 0 | 13.257 s |
| apps/web | `npm run format:check` | 0 | 1.224 s |
| apps/web | `npm run lint` | 0 | 2.374 s |
| apps/web | `npm run typecheck` | 0 | 4.611 s |
| apps/web | `npm run coverage` | 0 | 6.364 s |
| apps/web | `npm run build` | 0 | 5.559 s |
| apps/api | `./node_modules/.bin/jest --runInBand --testMatch '**/audit/functional.audit.cjs' --verbose` | 0 | 2.915 s |
| apps/api | `./node_modules/.bin/jest --runInBand --testMatch '**/audit/inventory.audit.cjs' --verbose` | 0 | 3.593 s |
| apps/api | `./node_modules/.bin/jest --runInBand --testMatch '**/audit/recovery.audit.cjs' --verbose` | 0 | 9.093 s |
| e2e | `npm test` | 0 | 23.221 s |
| root | `node e2e/compose-smoke.mjs --browser` | 0 | 105.171 s |
| root | `docker build --no-cache -f apps/api/Dockerfile -t <temporary-tag> .` | 0 | 93.440 s |
| root | `docker build --no-cache -f apps/web/Dockerfile -t <temporary-tag> .` | 0 | 33.825 s |
| apps/api | `npm audit --package-lock-only --json` | 1 | 4.037 s |
| apps/api | `npm audit --package-lock-only --json --omit=dev` | 0 | 2.707 s |
| apps/web | `npm audit --package-lock-only --json` | 0 | 2.479 s |
| e2e | `npm audit --package-lock-only --json` | 0 | 2.131 s |

The uncached web build and dependency audits were reused from the immediately preceding clean run because the final change affected only API cancellation. Both uncached image builds completed. The smoke script then verified the built SPA and Swagger UI in Chromium, private admin provisioning, migration, seeding, account and booking ID persistence across container replacement, and cancellation restoring the original inventory. It removed its disposable volume. A database outage probe with a fixed loopback port verified liveness 200 throughout and readiness 200 → 503 → 503 → 200 without an API restart. An inherited configuration-failure recovery exercise confirmed preservation of a sentinel row when the invalid signing secret was corrected. Hosted CI, public deployment and backup restoration remain unverified. [Infrastructure details](../infrastructure-audit.md)

The 18 moderate API development records account for the sole nonzero dependency audit. Regression red runs, killed mutations and WebKit's initial missing host libraries are documented separately. The post-fix application checks above all exited 0. [Security report](SECURITY_AUDIT.md) · [Mutation evidence](MUTATION_TEST_REPORT.md) · [Browser runs and genuine screenshots](BROWSER_AUDIT.md) · [Performance and resource usage](PERFORMANCE_REPORT.md)
