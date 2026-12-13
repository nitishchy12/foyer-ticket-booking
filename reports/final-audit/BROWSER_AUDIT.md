# Frontend and browser audit

The seven established browser journeys passed on three engines before and after the frontend fixes. Independent rapid submissions exposed five UI actions that could issue two requests for one intended operation. Five regression cases now verify one in-flight request and a fresh retry after rejection. A separate Chromium journey verifies a rejected purchase and cancellation against PostgreSQL, including the resulting history and availability.

## Environment and results

The baseline was `4aaaa90`. The rerun used the application at `d534d28`, which contains both frontend fixes. It used Node 24.18.0, Playwright 1.66.0, axe integration 4.14.1, PostgreSQL 16 in a disposable container, one worker and zero configured retries. Each engine received a new schema with its own migrations and administrator. These runs used Express and Vite on loopback. All successful rows below have exit code 0, no skips and no flaky results.

| Engine | Baseline | After frontend fixes | Scenarios |
| --- | --- | --- | --- |
| Chromium 160.0.8195.19 | 7/7, 15.70 s | 7/7, 16.25 s | Attendee checkout/cancellation, admin CRUD/inventory, access guard, sellout, mobile keyboard/axe, rapid buy, rapid add-seats |
| Firefox 162.0 | 7/7, 29.42 s | 7/7, 28.96 s | Same seven |
| WebKit 27.2 | 7/7, 25.19 s | 7/7, 35.33 s | Same seven |

The Playwright WebKit download targeted Ubuntu 24.04. Its first invocation on Ubuntu 26.04 failed to launch all seven cases before reaching the application. A private browser copy received the distribution's `libevent-2.1-7t64`, `libavif16`, `libmanette-0.2-0`, `libgav1-2` and `libhidapi-hidraw0` libraries in its headless launcher's library path. Both subsequent WebKit invocations passed. Preparing the isolated rerun also initially omitted `docs/openapi.yaml`; the API exited at startup. Restoring that tracked file from the tested revision allowed startup. No browser assertion or test setting was relaxed.

From the repository root, with the locked dependencies installed, API built and `E2E_DATABASE_URL` pointing at the dedicated `event_e2e` PostgreSQL database, the commands are:

```sh
node e2e/node_modules/playwright/cli.js install firefox webkit
npm test --prefix e2e
npm test --prefix e2e -- --browser firefox
npm test --prefix e2e -- --browser webkit
```

The baseline used ports 4101/4175. For the post-fix rerun, the archived tree used ports 4620/4720 in the runner and Playwright config and the same specification and assertions for all three engines. The Chromium rerun explicitly passed `--browser chromium`. Repeating the commands above sequentially on the default ports exercises the same journeys.

## Cancellation rerun after the final backend change

At `52fd71dbd5fdf5db6b1efff66bb02d4b6b9e87c9`, Firefox and WebKit each exercised the attendee checkout and cancellation journey against the rebuilt API and a fresh PostgreSQL schema. The browser's cancellation POST returned HTTP 200 with the original booking ID and CANCELLED status. Reload preserved the cancellation timestamp and disabled control. A fresh catalog lookup returned the original seat count. The chunked-framing boundary itself is exercised by the [API cancellation tests](../../apps/api/tests/cancellation.test.cjs).

| Engine | Selected cases | Playwright duration | Exit | Skipped / flaky |
| --- | --- | --- | --- | --- |
| Firefox 162.0 | 1 passed | 12.120 s | 0 | 0 / 0 |
| WebKit 27.2 | 1 passed | 7.763 s | 0 | 0 / 0 |

The runner used the same isolated port pair and WebKit libraries described above. The selection matched exactly one [attendee journey](../../e2e/tests/booking.spec.ts#L134) per invocation.

```sh
npm test --prefix e2e -- --browser firefox --grep 'guest registers, signs in, filters the live catalog, buys two tickets and cancels'
npm test --prefix e2e -- --browser webkit --grep 'guest registers, signs in, filters the live catalog, buys two tickets and cancels'
```

## Findings and fixes

| ID and severity | Requirement and observed failure at baseline | Root cause and correction | Regression evidence |
| --- | --- | --- | --- |
| UI-03 · medium | Engineering brief §10.1 asks for duplicate prevention on registration and sign-in. Two valid synchronous form submissions before the pending paint sent two POSTs from each form in Chromium. One was expected. | The handler at `apps/web/src/auth/AuthPage.tsx:103` (baseline) started validation for every submission. The disabled button at line 166 reflected render state. A ref now claims the action before validation and releases it when the submit promise settles. [Auth form](../../apps/web/src/auth/AuthPage.tsx#L104) | Both new cases saw two requests and failed at `3786912` (3 passed, 2 failed, exit 1, 3.17 s). At `f5fc453`, all 5 auth tests passed in 2.40 s, exit 0. A second browser dispatch counted one POST each. [Tests](../../apps/web/tests/auth.test.tsx#L93) |
| UI-04 · low | Audit §12 asks to exercise repeated forms. One create or edit intent sent two requests. The first event-code insert and its duplicate have different outcomes, and a redundant update could replay an older edit. The observed failure was duplicate HTTP delivery. | `apps/web/src/admin/EventForm.tsx:115` (baseline) called the mutation for every validated submit. A form-local ref now guards the write, releases on rejection and remains set through success and dialog dismissal. [Event form](../../apps/web/src/admin/EventForm.tsx#L120) | Both cases expected one write and counted two at `a655fd8`. The same Chromium submissions each issued one write at `c58c2ea`. [Tests](../../apps/web/tests/management.test.tsx#L197) |
| UI-05 · low | Audit §12 asks to exercise repeated cancellation. Two clicks delivered before the pending paint sent two cancellation requests. The backend prevents a second restoration; the duplicate can generate an avoidable conflict. | `apps/web/src/bookings/History.tsx:169` (baseline) called the mutation from each click. A synchronous guard now remains claimed until the mutation and its refresh settle. [Cancellation](../../apps/web/src/bookings/History.tsx#L174) | The new cancellation case also expected one write and counted two at `a655fd8`. Chromium counted one after the fix. The three management cases together produced 3 failed, 5 passed, exit 1, 3.40 s. At `c58c2ea`, management passed 8/8 in 2.50 s, exit 0. [Tests](../../apps/web/tests/management.test.tsx#L197) |

For independent reproduction, fill valid values, hold the network response, then dispatch two `form.requestSubmit()` calls within one browser event-loop turn, or two `confirm.click()` calls for cancellation. Count the outbound writes. Returning a controlled 503 keeps the form open for checking whether a corrected retry can reach the server. The deterministic overlap tests exercise a narrower timing window than a pair of ordinary clicks several frames apart. They make no guarantee about replay after an unknown server outcome.

```sh
npm test --prefix apps/web -- tests/auth.test.tsx
npm test --prefix apps/web -- tests/management.test.tsx
npm test --prefix apps/web
npm run typecheck --prefix apps/web
npm run lint --prefix apps/web
npm run format:check --prefix apps/web
```

The complete component suite passed 26/26 in 5 files in 3.24 s. Type checking, lint and formatting each exited 0.

## Independent Chromium journey

The [replay script](browser.audit.cjs) uses one disposable event, two attendees and a seeded admin. It connects to the actual application. Playwright intervenes only for the slow/aborted reads and the injected 401. Run against a fresh disposable database, seed an administrator using the repository instructions, and start the built API and Vite with matching `PORT`, `WEB_ORIGIN` and `API_PROXY_TARGET`. Export that administrator's credentials as `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the runner environment. The recorded run used API port 4619 and web port 4719. The script creates a separate temporary screenshot directory on each run.

```sh
AUDIT_BASE_URL=http://127.0.0.1:4719 node reports/final-audit/browser.audit.cjs
```

Exit code 0, wall time 8.367 s. The frontend matched the fixed frontend sources at `c58c2ea`. The baseline suite had already verified real registration and sign-out. The supplemental run began with API-created attendees and performed interactive sign-in.

| Check | Expected and observed |
| --- | --- |
| Direct access and navigation | Unauthenticated `/bookings` redirected to sign-in. Enter submitted valid credentials and restored the original destination with an empty history. Discover, browser Back, Forward and reload showed the appropriate route and retained the tab session. |
| Mobile, tablet and desktop | The catalog document fit 390, 768 and 1440 CSS pixels without horizontal scrolling. The 390px purchase control had a solid focus outline. Enter opened the named native dialog and focused Close. Forward and reverse Tab reached no background control. Escape closed it and restored focus to Book tickets. |
| Stale inventory | A second attendee purchased two of three seats while the first attendee had selected two. The first buyer received a real 409, a visible alert, no success heading and no persisted booking. Inventory refreshed to one seat and disabled confirmation until the quantity was corrected. [Screenshot](screenshots/real-inventory-conflict.png) |
| Corrected purchase | The first attendee changed the quantity to one. The confirmation displayed the receipt and led to booking history. [Screenshot](screenshots/confirmed-mobile-booking.png) |
| Cancellation conflict | After opening the dialog, the same attendee cancelled through another authenticated API request. The UI's stale confirmation received a real 409, showed the conflict, disabled further cancellation and displayed no local success notice. The history API returned CANCELLED. The catalog reported exactly one available seat, consistent with restoring the first attendee's one ticket once. [Screenshot](screenshots/real-cancellation-conflict.png) |
| Slow connection and recovery | The held GET exposed the accessible loading state. Aborting the initial GET and its configured retry displayed a connection error. Removing the injected fault and selecting Retry restored the live catalog. [Screenshot](screenshots/network-error-and-retry.png) |
| Expiry | One injected protected GET response with HTTP 401 cleared the tab session, redirected to sign-in and displayed the expiry status. This checks client handling of 401. |
| Diagnostics | Before deliberate faults, zero console errors, failed requests, HTTP errors and uncaught page errors. Across the complete run there were 5 console errors, 2 aborted GETs, two real 409s, one injected 401 and zero uncaught page errors. |

The three separate axe scans covered rejected booking, rejected cancellation and offline catalog at 390px. Each evaluated the `color-contrast` rule and returned zero violations and zero incomplete checks for the configured WCAG A/AA rules. The seven-scenario suite also checks sign-in, admin catalog, mobile discovery, and the open mobile booking dialog. Automated scans and keyboard checks cover the tested states. Screen-reader interaction, physical touch devices, OS zoom and full WCAG conformance remain unverified.

## Review inventory and limits

The 35 tracked files under `apps/web` and `e2e` were accounted for. Review covered all 13 handwritten application/style files, six test/support files, nine web build/configuration/entry files and the web lockfile, alongside the six browser runner/configuration/test files including its lockfile. The complete per-path register is in the [file ledger](FILE_REVIEW_LEDGER.md). The web and browser lockfiles both matched the dependency declarations in their manifests. The web lockfile contains 298 package entries, including six entries bundled under the WASM Tailwind package; the remaining 292 and all 19 browser entries have SHA-512 integrity values.

The browser suites cover selected workflows and widths with locally installed Linux engines. The harness deliberately holds or rejects selected requests to test state changes. The independent scripts and local browser sessions provide no hosted CI, public deployment, field latency or assistive-technology evidence.
