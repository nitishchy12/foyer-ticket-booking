# Development verification summary

The [December 13 engineering audit](final-engineering-audit.md) and [final verification](final-verification.md) cover the subsequent corrective work. Counts below refer to the original development baseline.

Foyer was exercised on December 11, 2026 (IST) with Node 24.18.0, PostgreSQL 16.16, Docker Engine 29.1.3, Docker Compose 5.3.1 and Chromium through Playwright 1.66.0. The final application and test code is present at Git revision `6a0af5c`. Later commits record evidence and documentation.

| Suite | Passed | Failed | Skipped | Evidence |
|---|---:|---:|---:|---|
| Jest unit and PostgreSQL HTTP integration tests | 92 | 0 | 0 | [Named cases across eight suites](backend-tests.json) |
| Vitest frontend component and utility tests | 19 | 0 | 0 | [Frontend results](frontend-tests.txt) |
| Playwright browser journeys using a real API and disposable PostgreSQL schema | 5 | 0 | 0 | [Screenshot run](e2e-playwright.json) and [browser and container checks](e2e-compose.md) |

The final clean checkout installed all three lockfiles, built both applications and passed the five browser journeys with zero retries or flaky cases in 20.2 seconds. The 14 screenshots come from a separate passing capture run.

| Suite | Lines | Statements | Branches | Functions |
|---|---:|---:|---:|---:|
| Backend | 94.64% | 94.32% | 92.52% | 89.18% |
| Frontend | 93.27% | 92.88% | 91.13% | 88.23% |

[Jest coverage by file](backend-coverage.json) · [Vitest coverage by file](frontend-coverage.json)

## Commands and checks

| Scope | Executed commands | Result |
|---|---|---|
| API | `npm run format`, `npm run lint`, `npm run generate`, `npm run typecheck`, `npm run build`, `npm run migrate`, `npm run coverage -- --json` | Passed. [Output](api-checks.txt) |
| Web | `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run coverage`, `npm run build` | Passed. [Output](web-checks.txt) |
| Browser | `npm test --prefix e2e` | All five real user, admin, authorization, sold-out and responsive journeys passed. Accessibility smoke checks cover selected pages and interactions. |
| Containers | `node e2e/compose-smoke.mjs --browser` | Production migration, private admin provisioning, booking and persistence across container replacement, cancellation and Chromium rendering. [Independent run](e2e-compose.md) |
| Static CI verification | Actionlint with ShellCheck | Passed locally. Hosted Actions requires a push. |
| Inventory | Concurrent Supertest requests followed by direct database assertions | Ten buyers competed for five seats. Five succeeded, five received 409, five confirmed rows persisted, zero seats remained. Two concurrent cancellations restored inventory once. Forced failures rolled back both writes. [Concurrency report](concurrency.md) |
| Independent review | Four temporary mutations to a disposable compiled copy, followed by restored-code tests | Each targeted assertion detected the changed behavior. [Review and fixes](review.md) |

## Dependency and repository checks

`npm audit --omit=dev` reported zero advisories for the backend production dependency tree. Full backend `npm audit` reported 18 moderate findings and zero high or critical findings. The outstanding findings are in the Jest and coverage development toolchain. The initial audit also reported three high findings through the Prisma CLI dependency tree. Updating the affected dependency and rerunning the tests removed those findings. Web and browser-runner audits reported zero advisories.

The original brief was compared to the committed attachment. The Git messages were checked for the exact Codex co-author trailer and the two preceding empty lines. The reachable repository blobs and pending reports were inspected for generated local credentials, recognizable provider tokens and private-key markers. No matches were found. The check does not replace reviewing future conversation exports before publication.

## Submission state

The application can be run and reviewed locally. Original user-visible exports of the main conversation and its three workstreams still require candidate access. The original attachment is retained under [prompts](../docs/ai-usage/). The candidate also needs to record any review or changes personally performed. Final packaging follows those commits, as specified in the brief. The [README](../README.md#submission) includes the bundle creation and restore commands.

The GitHub Actions workflow is committed. No hosted run or public deployment has been verified. No deployment provider credentials or managed database were configured for this project. A production deployment requires an approved host, HTTPS, persistent database, secrets and post-deployment verification. [Requirements matrix](../docs/requirements-traceability.md)
