# Browser, container and workflow verification

On December 11, 2026, Codex cloned commit `e07f81d40b1bc88713dfa6aea48c16de6ec7693e` into an empty temporary directory. The clone contained the committed application, lockfiles and migrations. Docker Engine 29.1.3 and Compose 5.3.1 built the production images. The API image ran Node 24.24.0. The browser runner used Node 24.18.0 and Playwright 1.66.0.

## Clean-clone production check

```bash
npm ci --prefix e2e
node e2e/compose-smoke.mjs --browser
```

Exit status was 0. The script allocated its own project name, host port, PostgreSQL volume and generated credentials. Both startup cycles reached healthy status for PostgreSQL, API and Nginx.

| Check | Observed outcome |
| --- | --- |
| Image build and migration | Both multi-stage builds passed. A fresh PostgreSQL 16 volume accepted the migration and the API readiness query. |
| Production assets | The SPA's deep link returned its HTML, the hashed script returned JavaScript and Chromium signed in and rendered the receipt. |
| API documentation | The YAML route returned the OpenAPI 3 document. Chromium rendered the Swagger title and event search operation through Nginx. |
| Administrator | The CLI provisioned a new account. The API authenticated it with the ADMIN role. |
| Attendee and demo data | The demo seed created real events. The API registered an attendee, searched concerts and booked two tickets. |
| Database persistence | Compose removed and recreated all three containers. Login returned the original user ID. Booking history returned the original ID with CONFIRMED status. |
| Cancellation | Cancellation changed the persisted booking to CANCELLED. A subsequent catalog query returned the original seat inventory. The compiled frontend displayed the reference and disabled the cancellation button. |
| Shutdown | The script removed only its temporary project, volume and locally named output images after the persistence checks. |

The script's final output was:

```text
Chromium rendered the interactive Swagger operation list and the production SPA receipt after sign-in.
Production assets, OpenAPI, Swagger, readiness, private admin provisioning, demo data, registration and booking verified. User and booking IDs persisted across compose down/up; cancellation restored the original inventory.
```

## Browser journey suite

`CAPTURE_SCREENS=1 npm test --prefix e2e` ran against a fresh, uniquely named schema in `event_e2e`. All five Chromium scenarios passed with no failures, skips, retries or flaky results in 31.39 seconds. They covered the attendee, administrator, authorization, sold-out and responsive keyboard journeys. The automated accessibility checks found zero violations for their configured rule tags on the desktop login and admin pages, mobile catalog and mobile booking dialog. The tablet check inspected horizontal overflow and navigation. [Playwright JSON results](e2e-playwright.json) · [Scenarios](../e2e/tests/booking.spec.ts) · [14 screenshots](../docs/screenshots/)

## Independent infrastructure review

The review found that a proxy shared by all attendees could collapse authentication rate limits onto one client address. The Compose API now accepts traffic on its internal network, Nginx replaces the forwarded client address, and direct development uses the default trust configuration. The initial image review also found the missing runtime Prisma config. Both clean-clone startup cycles loaded it and applied migrations before serving requests. Explicit Docker copy paths and dependency exclusions keep host dependencies out of both runtime images.

Actionlint 1.7.7, including ShellCheck, reported no diagnostics for the workflow at commit `d535d9d`. The checks ran locally. A hosted GitHub Actions result requires an authorized push or pull request. [Workflow](../.github/workflows/quality.yml)

## Final application revision

A clean clone of `6a0af5c` installed the three lockfiles, built both applications and ran the same five Playwright journeys. They passed in 20.2 seconds with zero failed, skipped or flaky cases. After the session interruption during a Docker image build, the full container smoke command was rerun from that checkout. It exited 0, including the browser checks and persistence assertions after replacing the containers. Its terminal output included:

```text
Chromium rendered the interactive Swagger operation list and the production SPA receipt after sign-in.
Production assets, OpenAPI, Swagger, readiness, private admin provisioning, demo data, registration and booking verified. User and booking IDs persisted across compose down/up; cancellation restored the original inventory.
```
