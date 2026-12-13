# Independent API contract simulation

**30 passed, 0 failed, 0 skipped.** These cases were written for this evaluation from the employer PDF pp. 1–2, the project's stricter catalog rules and its published API contract. The evaluator's private cases were unavailable. The suite used the public HTTP routes through Supertest, real Prisma queries, PostgreSQL 16.16 in a new loopback-only container and an injected UTC clock. Fresh random IDs isolated fixtures. The first run took 1.584 seconds under Jest on Node 24.18.0. After both database migrations, the readiness correction and the strengthened capacity regression, the same 30 cases passed again in 1.522 seconds. The neighboring default suite passed 98/98 in 7.161 seconds. [Executable suite](../../apps/api/audit/functional.audit.cjs) · [Project catalog rules](../../docs/catalog.md) · [API contract](../../docs/openapi.yaml)

From a clean checkout with an isolated local database named `event_test`, install using the API lockfile, build, migrate and run the command below from `apps/api`. The harness clears that database's application tables. `DATABASE_URL` and `JWT_SECRET` must point to the test environment. The older verification document includes a Docker recipe for allocating the disposable PostgreSQL instance. [Test harness](../../apps/api/tests/harness.cjs) · [Database setup recipe](../final-verification.md#reproduction-from-a-clean-checkout)

```sh
npm ci
npm run build
npm run migrate
node node_modules/jest/bin/jest.js --runInBand --testMatch '**/audit/functional.audit.cjs' --verbose
```

| Case | Requirement and reason for the input | Expected | Observed |
|---|---|---|---|
| H01 | Register a name containing an accented letter, emoji and surrounding Unicode whitespace. Log in with the canonical email and fetch new-account history. | 201, trimmed display name, normalized ordinary account, 200 login, empty history. | All matched. The two sessions contained the same four public user fields. |
| H02 | Purchase omits quantity. | 400, unchanged inventory and no receipt. | 400, 3 seats, 0 receipts. |
| H03 | Purchase quantity is null. | Same as H02. | 400, 3 seats, 0 receipts. |
| H04 | Purchase quantity is false. | Same as H02. | 400, 3 seats, 0 receipts. |
| H05 | Purchase quantity is the string "2". | Same as H02. | 400, 3 seats, 0 receipts. |
| H06 | Purchase quantity is zero. | Same as H02. | 400, 3 seats, 0 receipts. |
| H07 | Purchase quantity is −2. | Same as H02. | 400, 3 seats, 0 receipts. |
| H08 | Purchase quantity is 1.01. | Same as H02. | 400, 3 seats, 0 receipts. |
| H09 | Purchase quantity exceeds the documented maximum by one. | Same as H02. | 400, 3 seats, 0 receipts. |
| H10 | Purchase quantity is 2⁵³, outside the safe-integer range. | Same as H02. | 400, 3 seats, 0 receipts. |
| H11 | One valid ticket plus an unsolicited client total of 0.01. | Strict schema rejects the purchase. | 400, 3 seats, 0 receipts. |
| H12 | Malformed JSON at registration. | 400 VALIDATION_ERROR. | Matched. |
| H13 | JSON declared as ISO-8859-1. Exercise the previous charset regression. | 400 VALIDATION_ERROR under the published client-input convention. | Matched. |
| H14 | Registration sent as text/plain. | 400 VALIDATION_ERROR. | Matched. |
| H15 | JSON object containing a 17 KiB string exceeds the 16 KiB parser limit. | 400 VALIDATION_ERROR. | Matched. |
| H16 | Purchase refers to a malformed event identifier. | 400 VALIDATION_ERROR. | Matched. |
| H17 | Purchase refers to a well-formed absent event UUID. | 404 EVENT_NOT_FOUND. | Matched. |
| H18 | Cancel a well-formed absent booking before any purchase for that ID. | 404 BOOKING_NOT_FOUND. | Matched. |
| H19 | Authenticated PATCH on the PUT-only update path. | 404 NOT_FOUND under the application's route fallback. | Matched. No 405 requirement was inferred. |
| H20 | Create an event on February 30. | 400 VALIDATION_ERROR and no row for the new code. | Matched. |
| H21 | Date-time lacks an explicit UTC offset. | Same as H20. | Matched. |
| H22 | New event starts exactly at the injected clock. | Same as H20. | Matched. |
| H23 | New event starts one millisecond in the past. | Same as H20. | Matched. |
| H24 | Event name contains only nonbreaking and em spaces. | Same as H20. | Matched. |
| H25 | Two shows straddle UTC midnight at the end of leap day 2036. One is sold out. Inputs use +05:30 and the filter uses UTC dates. | Return only the sold-out event at 23:59:59.999Z on February 29. | Matched its ID, instant and zero stock. |
| H26 | Add one seat to capacity 999,999,999. Purchase one billion tickets at INR 9,999,999,999.99, then cancel. | Addition 200, purchase 201 with total 9999999999990000000.00 and zero stock, cancellation 200 restores one billion. | Matched, including SQL-backed inventory reads. |
| H27 | Buy two seats, rename, reprice, archive, attempt another purchase, read another account's history, then cancel twice. | New sale 404, other history empty, other cancellation 403. Owner cancellation 200 then 409. Original name, total 80.16 and three available seats persist. | All matched. |
| H28 | Request maximum allowed page and size for one matching event. | Page 1,000,000 with size 100, total 1, empty items. | Exact response matched. |
| H29 | Advance the clock to the booked event's start and retry purchase and cancellation. | Both 409 EVENT_ALREADY_STARTED. Two seats and the confirmed receipt remain. | Matched both responses and database state. |
| H30 | Same buyer sends independent purchase commands for two available seats, then makes a third attempt. | Two distinct 201 receipts, last attempt 409 INSUFFICIENT_SEATS. Two rows and zero stock. | Matched. |

The suite checks stable `VALIDATION_ERROR` on each H02–H11 and H20–H24 response. H26 also found an ordinary-suite gap during mutation testing. The focused cancellation regression separately exercises a body of the wrong media type sent with Content-Length and chunked framing, verifies persistent state on each rejection, and completes a bodyless cancellation. [Mutation results](MUTATION_TEST_REPORT.md) · [Cancellation regression](../../apps/api/tests/cancellation.test.cjs#L116)

Additional evidence covers dependency refusal and recovery, expired and malformed tokens, real concurrent requests, transaction faults and application restart. Those results belong to the named suites and reports and are excluded from the count of 30. The API permits successive purchases when stock permits (H30). The specification does not promise deduplication after a lost response. [HTTP tests](../../apps/api/tests/http.test.cjs) · [Authentication tests](../../apps/api/tests/auth.test.cjs) · [Concurrency report](CONCURRENCY_TEST_REPORT.md) · [Test execution](TEST_EXECUTION_REPORT.md)
