# Requirements traceability

## Sources and interpretation

The Incubyte *TDD Kata: Event Ticket Booking System* PDF linked in the assessment email defines the employer's requirements. Its four pages were checked against the implementation and submission artifacts. The retrieved PDF had SHA-256 `ccd6799dd88f1c8dfdbfd058e3951bba6521731338df29fc51dda96fc094a409`. The candidate's [engineering brief](../docs/ai-usage/assessment.txt) adds constraints such as PostgreSQL, Argon2id, four kinds of tests, percentage targets and 14 particular screenshots. The email gives a deadline of **13 December 2026 at 22:00 IST** and provides the submission form.

Use the table below for an employer-facing decision. Its rows group checks that satisfy one obligation. For example, “five successful purchases,” “five confirmed rows” and “zero seats left” are three assertions in one inventory experiment. The later 433 stable detail IDs preserve the project-level review trail. They should never be summed as a count of distinct employer requirements.

**PASS** means the cited behavior was observed by a test or the specified artifact was inspected. **PARTIAL** means part was established and the evidence column identifies what remains. **FAIL** means the current artifact or outcome misses the obligation. **NOT VERIFIED** means there is insufficient independent evidence. **NOT APPLICABLE** marks a conditional activity whose prerequisite has not been selected or authorized. A source-level PASS applies only to the source property named in that row. The final execution log identifies the revisions and environment actually tested. [Final verification](../reports/final-verification.md)

## Employer requirements and the evidence that decides them

| Requirement in the employer PDF | Implementation or deliverable | How to reproduce or inspect the evidence | Status |
|---|---|---|---|
| p1 · Supported backend and persistent database | Express/TypeScript, Prisma schema, PostgreSQL migrations | Inspect both API manifests and the SQL schema. Run the [container replacement check](../e2e/compose-smoke.mjs) and compare the stored account and booking IDs before and after replacement. | PASS |
| p1 · Register, sign in, protect routes with tokens | `auth.ts`, `app.ts`, `AuthPage.tsx` | `auth.test.cjs` exercises real registration, password verification, valid and invalid logins and protected access. The guest browser journey signs in through the frontend. | PASS |
| pp1–2 · Admin creates and edits complete events; IDs and codes stay unique | `events.ts`, Event migration and admin form | `events.test.cjs` checks the persisted event fields, competing duplicate creation, retained own code and rejected duplicate updates. Ordinary-user requests must get 403. | PASS |
| pp1–2 · Upcoming catalog; name, venue, category, date and price search | `eventsRouter`, `Discovery.tsx`, `Filters.tsx` | Event discovery tests exercise both protected endpoints, date and price boundaries, case-insensitive text, combined queries and empty results. The browser guest journey filters actual data. | PASS |
| p1 · Admin removes an event and adds inventory | Event archive and capacity handlers, `Admin.tsx` | Archive and seat-addition cases verify absence from the catalog, changed stock and role restrictions. The administrator browser journey operates both controls. | PASS |
| pp1–2 · Authenticated purchase accepts a positive whole quantity up to the available seats. Failures leave stock unchanged and past starts are refused. | `bookings.ts` purchase and event lock | Purchase parameterized cases include zero, negative, fractional, missing, excessive, sold-out and exact-start inputs. Exact-inventory, rollback and competing-purchase cases inspect PostgreSQL state. | PASS |
| p2 · Store buyer, event, quantity, purchase-time total, booking instant and status | Booking schema, snapshot, decimal multiplication and injected clock | Exact-inventory test reads the receipt and row. History and repricing tests check purchased values after event changes. The audit strengthened the date assertion after an incorrect date survived the baseline suite. [Mutation evidence](../reports/test-quality-audit.md) | PASS |
| pp1–2 · Private booking history, owner-only future cancellation and exactly-once seat return | GET /api/bookings/me, POST /api/bookings/:id/cancel | `history.test.cjs` isolates users. `cancellation.test.cjs` asserts ownership, start cutoff, persisted status and inventory after duplicate requests. [Independent concurrency runs](../reports/concurrency.md) | PASS |
| p2 · React SPA with HTML5, CSS3, Tailwind and working customer flows | Web entry point, auth, discovery, booking and history components | Inspect Vite/Tailwind configuration and source. Run Chromium guest, last-ticket and mobile journeys. Component tests also disable booking on started events and restrict cancellation after start. | PASS |
| p2 · Admin UI supports create, update, delete, add seats | `Admin.tsx`, `EventForm.tsx`, role-aware navigation | Chromium admin and authorization scenarios verify changes via UI and API and reject ordinary-user access. | PASS |
| p2 · Visually appealing and responsive experience | Foyer layouts, controls, dialogs and responsive styles | Screenshots, viewport overflow, focus and axe checks establish observable behavior on sampled sizes. Aesthetic quality and evaluator preference remain judgments. [Captured screens](screenshots/) | PASS |
| pp2–3 · Tests before features, visible red/green/refactor history and meaningful coverage | Git development history, tests, reports and catalog refactor | The unchanged purchase test content independently failed at `6489b1b` and passed at `0241951`. Other feature pairs are listed in §13. An early catalog test snapshot lacks its harness; that isolated snapshot cannot independently reproduce its contemporaneous run. [TDD replay and limits](../reports/test-quality-audit.md) | PASS |
| pp2–3 · Maintainability, clear design and descriptive Git commits | Feature modules and dependency boundaries, decisions and Git messages | Inspect the transaction and catalog code, decision trade-offs and baseline commit review. This is an engineering judgment grounded in concrete examples. [Architecture decisions](architecture-decisions.md) · [Commit review](../reports/test-quality-audit.md) | PASS |
| p3 · AI attribution with two empty lines and a co-author trailer wherever AI contributed | Git commit bodies and trailers | Inspect `git log --reverse --format=%B` for the exact suffix. The audit checked all 63 baseline messages and covers audit commits in the final handoff. | PASS |
| p3 · README gives project overview and local backend/frontend setup, screenshots and test results | README, example environment, migration, seed, captures and reports | Follow the setup instructions in a clean clone, view both the SPA and Swagger UI, and compare the test report with the independent rerun. | PASS |
| p3 · “My AI Usage” identifies tools, how they were used, and the candidate's reflection | README AI section lists the tool, contributions and evidence | Tool-use disclosure is present. Only Nitish can add a truthful personal reflection on how the workflow affected him. | PARTIAL |
| p3 · Discuss actual AI usage at interview | README disclosure, review checklist and interview notes | Source files and questions support preparation. Nitish's understanding and ability to defend decisions cannot be verified by an agent. | NOT VERIFIED |
| pp3–4 · Include every original AI session under prompts/ or verified public share links | Original attachment and archive inventory | Inspect `git ls-tree -r HEAD docs/ai-usage` and compare it with the session inventory. Full user-visible records for the main discussion and review workstreams are outstanding. Summaries, model-written reconstructions and the assessment prompt alone do not satisfy this requirement. | FAIL |
| p4 · Dedicated repository started after receipt | Root commit `29b5fbd`, original directory inspection and receipt timestamp | Receipt 10 Dec 2026 16:05:14 UTC (21:35:14 IST). Root commit 11 Dec 2026 11:44:34 IST. Inspect `git rev-list --max-parents=0 --all` and `git show -s --format='%aI %cI' 29b5fbd`. | PASS |
| p4 · Original solution without reuse or plagiarism | Initial checkout, file additions, tests-first sequence and AI disclosure | Observed history is consistent with fresh development. Git does not establish the provenance of all ideas or unseen sources. Candidate review and genuine conversation records are still needed for full provenance. | PARTIAL |
| pp3–4 · Submit public repository link **or** verified full Git bundle link | Submission section of README and original form | No final public link or verified deliverable bundle is present. Commit all required exports and reflection, then follow the bundle verification, clone, upload and submission steps or use the public-repository option with approval. | FAIL |
| pp3–4 · Optional live application URL | Deployment | No public deployment or verification run is recorded. Public deployment is optional in the employer PDF. | NOT VERIFIED |

## Project engineering checks

In the tables that follow, **Employer** identifies direct acceptance evidence for an employer obligation above. **Project** denotes the candidate's more specific implementation choice, operational check or test criterion. **Optional** covers optional hosting or hosted workflow execution, and **Target** covers additional engineering goals. Each row inherits the test paths and implementation named in its section. When a row cites a file, inspect that file; where it cites a case, run the named suite against a disposable test database using the [verification commands](../README.md#verification). The detailed results are available in the [backend test inventory](../reports/backend-tests.json), [frontend case inventory](../reports/frontend-tests.txt) and [final rerun](../reports/final-verification.md).

## 01 Foundation and ownership (§§1–4, 9, 16–18, 29, 34)

Implementation in Git history, workspace package manifests, lockfiles and [design decisions](decisions.md). No HTTP endpoint applies.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 01-01 | Fresh dedicated repository | Employer | Directory inspection plus single root commit 29b5fbd; date comparison in employer table | PASS |
| 01-02 | Start after receiving the assessment | Employer | Mailbox receipt timestamp and root author/committer instants in employer table | PASS |
| 01-03 | Inspect the directory before initialization | Project | Original workstream reported checking an empty directory; Git retains its first committed tree, not the prior directory state | PARTIAL |
| 01-04 | Preserve the original request | Project | Root commit `29b5fbd`, empty directory inspection and original attachment | PASS |
| 01-05 | Record initial assumptions and a first failing-test plan | Project | Root commit `29b5fbd`, empty directory inspection and original attachment | PASS |
| 01-06 | Original work without importing earlier personal or external repositories | Employer | Fresh root and incremental files are consistent with original development; complete original chat archive and candidate provenance review remain pending | PARTIAL |
| 01-07 | Do not modify unrelated repositories | Project | This repository records its own paths. Git cannot certify changes or absence of changes elsewhere on the machine. | NOT VERIFIED |
| 01-08 | Genuine timestamps and unmodified history | Project | Root author/committer timestamps follow assessment receipt; timestamps from Git do not independently prove the absence of rewriting. | PARTIAL |
| 01-09 | Commit real red tests before green implementations | Employer | The buyer tests precede the feature; independent exact-tree red and green replay in reports/test-quality-audit.md. Other historical cycles have varying replayability. | PASS |
| 01-10 | Keep feature work on a branch before integration | Project | Assessment branch and fast-forward sequence recorded during development; the final refs alone cannot reconstruct every historical branch state. | PARTIAL |
| 01-11 | Descriptive focused commits | Employer | Git history and documented development sequence | PASS |
| 01-12 | Disclose AI in commit bodies and co-author trailers | Employer | Git history and documented development sequence | PASS |
| 01-13 | Real PostgreSQL for persistent records | Employer | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-14 | Node 24 LTS and strict TypeScript | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-15 | Express, Prisma, Zod, Argon2id, JWT and Pino | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-16 | Jest and Supertest with a database harness | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-17 | React, Vite, Router, Query, Hook Form, Zod and Tailwind | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-18 | Vitest, Testing Library and Playwright | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-19 | Committed package locks and reproducible installs | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-20 | Feature-oriented modular monolith | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-21 | No external coordinators for inventory | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-22 | Deterministic test clock injection | Project | Workspace manifests, TypeScript configuration, source imports and test harness | PASS |
| 01-23 | Prevent credential inclusion | Project | Scoped history scan and Git ignore checks in reports/security-audit.md; covers inspected markers and known local values | PASS |
| 01-24 | Keep actual and candidate-attributed contributions distinct | Employer | [Conversation inventory](../docs/ai-usage/README.md) and README AI section | PASS |
| 01-25 | Preserve complete original AI tool exports for every session | Employer | Required original transcripts are missing. Compare prompts/ against its current session inventory, including audit workstreams. | FAIL |
| 01-26 | Candidate personally reviews and explains submission | Employer | Candidate must complete a real review and be able to discuss the work; only Nitish can attest this. | NOT VERIFIED |

## 05.1 Authentication and provisioning (§§5.1, 12, 14.1)

API `apps/api/src/auth.ts`, `shared.ts`, `apps/api/src/seed.ts`. POST /api/auth/register and /api/auth/login. UI `apps/web/src/auth/AuthPage.tsx`, `lib/api.ts`, `App.tsx`. Evidence in `apps/api/tests/auth.test.cjs`, `seed.test.cjs`, `http.test.cjs` and the browser guest journey.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.1-01 | Register with name, email and password | Employer | register normalizes email, hashes the password and returns only public user data | PASS |
| 05.1-02 | Normalize surrounding whitespace and email case | Project | register normalizes email, hashes the password and returns only public user data | PASS |
| 05.1-03 | Store the Argon2id hash | Project | register normalizes email, hashes the password and returns only public user data | PASS |
| 05.1-04 | Never return the hash | Project | register normalizes email, hashes the password and returns only public user data | PASS |
| 05.1-05 | Registration returns only ordinary user fields and a signed token | Employer | register normalizes email, hashes the password and returns only public user data | PASS |
| 05.1-06 | Validate email address | Project | reject invalid or privileged registration; strict required fields | PASS |
| 05.1-07 | Validate password length | Project | reject invalid or privileged registration; strict required fields | PASS |
| 05.1-08 | Reject blank names | Project | reject invalid or privileged registration; strict required fields | PASS |
| 05.1-09 | Reject malformed or missing credentials | Project | reject invalid or privileged registration; strict required fields | PASS |
| 05.1-10 | Reject public role assignment | Project | reject invalid or privileged registration; strict required fields | PASS |
| 05.1-11 | Enforce unique normalized emails in the database | Project | duplicate registrations share one normalized identity | PASS |
| 05.1-12 | Valid credentials issue a token | Employer | valid credentials restore the public session; wrong credentials have a uniform error | PASS |
| 05.1-13 | Reject incorrect password | Employer | valid credentials restore the public session; wrong credentials have a uniform error | PASS |
| 05.1-14 | Reject unknown account | Employer | valid credentials restore the public session; wrong credentials have a uniform error | PASS |
| 05.1-15 | Return uniform credential errors | Project | valid credentials restore the public session; wrong credentials have a uniform error | PASS |
| 05.1-16 | Reject absent authentication | Employer | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-17 | Reject invalid signatures | Employer | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-18 | Reject expired tokens | Project | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-19 | Check expected algorithm | Project | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-20 | Check issuer and audience | Project | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-21 | Reject unknown subjects | Project | protected API verifies signature, expiry, claims and current account | PASS |
| 05.1-22 | Authorize with the current stored role | Project | auth.ts authenticate loads the account role for each request; auth and catalog tests reject ordinary-user writes. No role-rotation race is asserted. | PASS |
| 05.1-23 | Seed an administrator without a public endpoint | Project | admin provisioning is repeatable and never promotes an existing attendee | PASS |
| 05.1-24 | Never promote a pre-existing attendee | Project | admin provisioning is repeatable and never promotes an existing attendee | PASS |
| 05.1-25 | Repeat provisioning safely | Project | admin provisioning is repeatable and never promotes an existing attendee | PASS |
| 05.1-26 | Require a configured secure password for provisioning | Project | src/seed.ts provision calls the shared password/email schemas; seed.test.cjs checks real provisioning and unit/credentials.test.cjs verifies the boundaries. | PASS |
| 05.1-27 | Limit repeated auth requests with 429 and stable code | Project | limits are per client through the explicitly configured ingress | PASS |
| 05.1-28 | Restore signed-in tab after refresh, clear session on logout or 401 | Project | Actual guest journey reloads after sign-in and cancellation. catalog.test.tsx checks expiration, and auth.test.tsx checks sign-out. | PASS |

## 05.2a Event creation (§§5.2, 6, 14.2)

API `apps/api/src/events.ts`, Event table in `apps/api/prisma`. POST /api/events. UI `apps/web/src/admin/EventForm.tsx`. Tests in `apps/api/tests/events.test.cjs`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.2a-01 | Generate a unique event UUID | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-02 | Return the created event with status 201 | Project | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-03 | Persist an uppercase trimmed event code | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-04 | Store name, venue and category | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-05 | Store explicit-offset event start as a UTC instant | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-06 | Persist INR price to two decimal places | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-07 | Store initial capacity and seats available | Employer | create an event persists normalized codes, exact prices, UTC instants and initial capacity | PASS |
| 05.2a-08 | Require bearer authentication | Employer | create an event requires authentication and an administrator | PASS |
| 05.2a-09 | Allow only administrators to create | Employer | create an event requires authentication and an administrator | PASS |
| 05.2a-10 | Enforce unique codes at database level | Employer | database uniqueness resolves simultaneous normalized duplicates | PASS |
| 05.2a-11 | Concurrent duplicate creation yields exactly one persistent event | Project | database uniqueness resolves simultaneous normalized duplicates | PASS |
| 05.2a-12 | Expose stable DUPLICATE_EVENT_CODE conflict | Employer | database uniqueness resolves simultaneous normalized duplicates | PASS |
| 05.2a-13 | Require all mandatory fields | Employer | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-14 | Reject unsupported categories | Project | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-15 | Reject invalid dates and missing offsets | Project | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-16 | Reject negative, excessive and overprecision prices | Project | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-17 | Reject negative, fractional, string and excessive seats | Project | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-18 | Reject unknown attributes | Project | requires all event attributes and parameterized rejects invalid cases | PASS |
| 05.2a-19 | Permit free and initially sold-out events | Project | Schema permits zero price and seats. Discovery fixture and sold-out browser test exercise zero availability; no dedicated API create test combines zero price with zero initial seats. | PARTIAL |

## 05.2b Catalog changes (§§5.2, 7, 14.2, 14.5)

API `apps/api/src/events.ts`, `shared.ts`. PUT and DELETE /api/events/:id and POST /api/events/:id/add-seats. UI `apps/web/src/admin/Admin.tsx` and `EventForm.tsx`. Tests in `apps/api/tests/events.test.cjs`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.2b-01 | Apply only supplied editable fields | Project | edits only supplied attributes and can retain its code | PASS |
| 05.2b-02 | Retain the same normalized event code | Project | edits only supplied attributes and can retain its code | PASS |
| 05.2b-03 | Persist updated venue and price | Employer | edits only supplied attributes and can retain its code | PASS |
| 05.2b-04 | Reject a code owned by another event | Employer | refuses a duplicate code and changes nothing else | PASS |
| 05.2b-05 | Roll back all changes on a conflicting code | Project | refuses a duplicate code and changes nothing else | PASS |
| 05.2b-06 | Reject empty updates | Project | rejects edits to inventory, unknown fields, invalid values and empty updates | PASS |
| 05.2b-07 | Reject direct seat changes | Project | rejects edits to inventory, unknown fields, invalid values and empty updates | PASS |
| 05.2b-08 | Reject direct capacity changes | Project | rejects edits to inventory, unknown fields, invalid values and empty updates | PASS |
| 05.2b-09 | Reject invalid or privileged attributes | Project | rejects edits to inventory, unknown fields, invalid values and empty updates | PASS |
| 05.2b-10 | Reject a revised start at the current instant | Project | rejects edits to inventory, unknown fields, invalid values and empty updates | PASS |
| 05.2b-11 | Restrict updates to admins | Employer | enforces ownership of admin operations and validates identifiers | PASS |
| 05.2b-12 | Report invalid UUIDs | Project | enforces ownership of admin operations and validates identifiers | PASS |
| 05.2b-13 | Report missing events | Project | enforces ownership of admin operations and validates identifiers | PASS |
| 05.2b-14 | Restrict deletion to admins | Employer | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | PASS |
| 05.2b-15 | Hide archived events | Employer | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | PASS |
| 05.2b-16 | Keep archived row and deletion timestamp | Project | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | PASS |
| 05.2b-17 | Reject edits and repeated deletion of archived rows | Project | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | PASS |
| 05.2b-18 | Return 200 and updated inventory after an addition | Employer | simultaneous additions persist each increment in capacity and availability | PASS |
| 05.2b-19 | Serialize concurrent additions | Project | simultaneous additions persist each increment in capacity and availability | PASS |
| 05.2b-20 | Increase capacity and availability by exactly the requested counts | Employer | simultaneous additions persist each increment in capacity and availability | PASS |
| 05.2b-21 | Accept only positive whole seat additions | Project | rejects malformed seat additions without changing inventory | PASS |
| 05.2b-22 | Reject zero, negative, malformed, excessive and missing values | Project | rejects malformed seat additions without changing inventory | PASS |
| 05.2b-23 | Preserve inventory after validation errors | Project | rejects malformed seat additions without changing inventory | PASS |
| 05.2b-24 | Bound total capacity so cancellation can safely return outstanding seats | Project | reserves enough integer space for outstanding tickets to be cancelled | PASS |
| 05.2b-25 | Enforce admin on additions | Employer | protects the route and rejects missing and deleted events | PASS |
| 05.2b-26 | Reject unauthenticated additions | Project | protects the route and rejects missing and deleted events | PASS |
| 05.2b-27 | Reject additions to missing or archived events | Project | protects the route and rejects missing and deleted events | PASS |

## 05.3 Discovery and search (§§5.2–5.3, 14.2)

API `apps/api/src/events.ts`. GET /api/events and /api/events/search. UI `apps/web/src/events/Discovery.tsx`, `Filters.tsx`. Tests in `apps/api/tests/events.test.cjs`. [Documented filter boundaries](catalog.md).

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.3-01 | Require authentication on catalog and search | Employer | authenticates both catalog endpoints | PASS |
| 05.3-02 | Return upcoming events by default | Employer | lists upcoming rows including sold-out, excludes removed and started events | PASS |
| 05.3-03 | Exclude past and exactly-started events | Employer | lists upcoming rows including sold-out, excludes removed and started events | PASS |
| 05.3-04 | Include sold-out upcoming events | Project | lists upcoming rows including sold-out, excludes removed and started events | PASS |
| 05.3-05 | Exclude deleted events | Employer | lists upcoming rows including sold-out, excludes removed and started events | PASS |
| 05.3-06 | Deterministic order by start time and ID | Project | stable page ordering breaks start-time ties by id | PASS |
| 05.3-07 | Page using bounded page size and number | Project | stable page ordering breaks start-time ties by id | PASS |
| 05.3-08 | Keep metadata consistent with results | Project | stable page ordering breaks start-time ties by id | PASS |
| 05.3-09 | Return an empty array past the last page | Project | stable page ordering breaks start-time ties by id | PASS |
| 05.3-10 | Partial name search | Employer | partial name and venue are case insensitive and treat SQL wildcards as literal text | PASS |
| 05.3-11 | Partial venue search | Employer | partial name and venue are case insensitive and treat SQL wildcards as literal text | PASS |
| 05.3-12 | Match text case-insensitively | Project | partial name and venue are case insensitive and treat SQL wildcards as literal text | PASS |
| 05.3-13 | Treat SQL pattern characters literally | Project | partial name and venue are case insensitive and treat SQL wildcards as literal text | PASS |
| 05.3-14 | Filter category without case sensitivity | Employer | category and price filters work independently and in combination | PASS |
| 05.3-15 | Filter minimum price inclusively | Employer | category and price filters work independently and in combination | PASS |
| 05.3-16 | Filter maximum price inclusively | Employer | category and price filters work independently and in combination | PASS |
| 05.3-17 | Combine filters with AND | Project | category and price filters work independently and in combination | PASS |
| 05.3-18 | Support a legitimate empty result | Project | category and price filters work independently and in combination | PASS |
| 05.3-19 | Filter start date | Employer | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | PASS |
| 05.3-20 | Filter end date | Employer | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | PASS |
| 05.3-21 | Include both edges of instant ranges | Project | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | PASS |
| 05.3-22 | Include the entire UTC day for date-only bounds | Project | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | PASS |
| 05.3-23 | Reject inverted date ranges | Project | rejects malformed filter or pagination, parameterized cases | PASS |
| 05.3-24 | Reject inverted price ranges | Project | rejects malformed filter or pagination, parameterized cases | PASS |
| 05.3-25 | Reject invalid dates and price strings | Project | rejects malformed filter or pagination, parameterized cases | PASS |
| 05.3-26 | Reject malformed pagination | Project | rejects malformed filter or pagination, parameterized cases | PASS |
| 05.3-27 | Reject unknown filters and categories | Project | rejects malformed filter or pagination, parameterized cases | PASS |
| 05.3-28 | Serve static search path and query the actual API from the frontend | Employer | both catalog endpoints and browser guest search journey | PASS |

## 05.4 Booking (§§5.4, 7, 14.3, 14.6)

API `apps/api/src/bookings.ts`, `shared.ts`; POST /api/events/:id/book. UI `apps/web/src/events/BookingDialog.tsx`. Tests in `apps/api/tests/bookings.test.cjs`, `events.test.cjs`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.4-01 | Require authentication | Employer | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-02 | Reject missing events | Project | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-03 | Reject deleted events | Project | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-04 | Reject a past event | Employer | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-05 | Reject the exact start boundary | Project | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-06 | Refuse insufficient seats | Employer | missing, deleted, started and insufficient events cannot be booked | PASS |
| 05.4-07 | Reject zero tickets | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-08 | Reject negative tickets | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-09 | Reject fractional tickets | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-10 | Reject a missing ticket count | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-11 | Reject a string count | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-12 | Reject excessive ticket count | Project | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-13 | Reject client-supplied order total | Project | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-14 | Leave inventory and records unchanged on invalid input | Employer | invalid booking changes nothing, seven parameterized bodies | PASS |
| 05.4-15 | Book multiple tickets | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-16 | Allow purchase of exactly remaining inventory | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-17 | Reject further purchases of sold-out events | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-18 | Decrease inventory by exactly purchased quantity | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-19 | Persist booking ID, event and user IDs | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-20 | Store quantity, unit price and total | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-21 | Store confirmation status, bookedAt and cancellation state | Employer | Strengthened bookings.test.cjs exact inventory case asserts the HTTP and committed DB bookedAt equal the injected clock. See TQ-01 in reports/test-quality-audit.md. | PASS |
| 05.4-22 | Return authoritative backend totals | Employer | exact inventory purchase stores the quantity and exact decimal price | PASS |
| 05.4-23 | Book a single ticket | Employer | ten distinct users contend for five seats | PASS |
| 05.4-24 | Unit price and total remain exact through supported maxima | Project | large valid quantities retain every paisa at the upper price boundary; regression b594944 and fix 11537c0 | PASS |
| 05.4-25 | Avoid JavaScript floating point money operations | Project | large valid quantities retain every paisa at the upper price boundary; regression b594944 and fix 11537c0 | PASS |
| 05.4-26 | Inventory deduction and booking insertion use the same transaction | Project | failed booking insert rolls inventory deduction back | PASS |
| 05.4-27 | Roll back inventory on insertion failure | Project | failed booking insert rolls inventory deduction back | PASS |
| 05.4-28 | Ten users can purchase only five available seats | Project | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | PASS |
| 05.4-29 | Exactly five requests succeed and five conflict | Project | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | PASS |
| 05.4-30 | Exactly five confirmed rows persist | Project | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | PASS |
| 05.4-31 | Final stock is zero | Project | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | PASS |
| 05.4-32 | Conflicts leave no booking record | Project | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | PASS |
| 05.4-33 | Serialize booking with administrator price changes | Project | repricing and booking agree on one complete price snapshot | PASS |
| 05.4-34 | Serialize booking with archiving and reject later purchases | Project | archiving and booking serialize into a valid inventory and history | PASS |
| 05.4-35 | Serialize booking with seat additions without lost updates | Project | a booking overlapping a seat addition preserves both inventory changes | PASS |

## 05.5 History (§§5.5, 14.2–14.4)

API `apps/api/src/bookings.ts`; GET /api/bookings/me. UI `apps/web/src/bookings/History.tsx`. Tests in `apps/api/tests/history.test.cjs` and `cancellation.test.cjs`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.5-01 | Require authenticated history | Employer | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-02 | Only return current user bookings | Employer | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-03 | Return an empty list for a new user | Project | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-04 | Return purchase-time event identity and details | Project | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-05 | Keep prices unchanged after repricing | Employer | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-06 | Preserve purchased details following rescheduling or deletion | Project | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-07 | Expose current start time for cancellation deadlines | Project | history is owner-scoped and retains purchased details after catalog changes and removal | PASS |
| 05.5-08 | Include cancelled bookings | Employer | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.5-09 | Include cancellation timestamp and status | Project | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.5-10 | Return quantity, booking time and confirmed status | Employer | bookings.test.cjs purchase and history.test.cjs owner case exercise shared present() serializer. Compare bookedAt with the injected clock in the purchase test. | PASS |

## 05.6 Cancellation (§§5.6, 7, 14.4, 14.6)

API `apps/api/src/bookings.ts`; POST /api/bookings/:id/cancel. UI `apps/web/src/bookings/History.tsx`. Tests in `apps/api/tests/cancellation.test.cjs`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 05.6-01 | Booking must exist | Project | ownership, existence and authentication checks leave inventory untouched | PASS |
| 05.6-02 | Require a signed session | Employer | ownership, existence and authentication checks leave inventory untouched | PASS |
| 05.6-03 | Only its owner may cancel | Employer | ownership, existence and authentication checks leave inventory untouched | PASS |
| 05.6-04 | Failed ownership or existence checks leave seats unchanged | Project | ownership, existence and authentication checks leave inventory untouched | PASS |
| 05.6-05 | Cancellation requires confirmed status | Employer | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-06 | Set status to CANCELLED | Employer | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-07 | Persist cancellation timestamp | Project | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-08 | Retain booking record | Employer | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-09 | The same booking cannot be cancelled twice | Employer | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-10 | Concurrent cancellation returns seats exactly once | Project | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-11 | Upcoming deleted events allow legitimate cancellation | Project | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | PASS |
| 05.6-12 | Refuse cancellation when event started | Employer | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | PASS |
| 05.6-13 | Refuse cancellation at the exact start | Project | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | PASS |
| 05.6-14 | Do not change seats or status after cutoff | Project | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | PASS |
| 05.6-15 | Concurrent purchases and cancellations preserve inventory and active ticket count | Project | simultaneous booking and cancellation preserve the seat balance | PASS |
| 05.6-16 | Roll back status and timestamp if inventory restoration fails | Project | failure restoring inventory rolls the status change back | PASS |

## 06 Storage and concurrency (§§6–7, 9)

Implementation `apps/api/prisma/schema.prisma`, `prisma/migrations/202612110001_initial/migration.sql`, `apps/api/src/shared.ts`, `events.ts`, `bookings.ts`. All event writes and booking endpoints. [Independent database contention audit](../reports/concurrency.md).

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 06-01 | Users, Events and Bookings have UUID primary keys | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-02 | Booking references real users and events | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-03 | Foreign keys restrict deletion | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-04 | Enforce non-null mandatory fields | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-05 | Persist authenticated roles and booking statuses as constrained enums | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-06 | Enforce normalized email and code uniqueness | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-07 | Use nonnegative decimal unit prices | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-08 | Check total price equals stored unit price times quantity | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-09 | Require positive booking quantities | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-10 | Match cancellation status to timestamp | Employer | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-11 | Index upcoming catalog and owner history | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-12 | Store timestamps in PostgreSQL timestamptz(3) | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-13 | Database migrations reproducibly build schema | Project | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | PASS |
| 06-14 | Database independently enforces stock bounds and canonical codes | Project | PostgreSQL independently rejects invalid inventory, price and noncanonical code | PASS |
| 06-15 | Lock event row with SELECT FOR UPDATE | Project | [Review](../reports/review.md); competing requests and transaction rollback tests | PASS |
| 06-16 | Recheck eligibility after acquisition | Project | [Review](../reports/review.md); competing requests and transaction rollback tests | PASS |
| 06-17 | Same lock order for booking, admin and cancellation writes | Project | [Review](../reports/review.md); competing requests and transaction rollback tests | PASS |
| 06-18 | No process-local coordination | Project | [Review](../reports/review.md); competing requests and transaction rollback tests | PASS |
| 06-19 | Protect historical details and current eligibility separately | Project | [Review](../reports/review.md); competing requests and transaction rollback tests | PASS |

## 08 HTTP, logging and security (§§8, 12, 24)

Implementation in `apps/api/src/app.ts`, `server.ts`, `config.ts`, `auth.ts` and `shared.ts`. All endpoints. Cases in `apps/api/tests/http.test.cjs`, auth, event, booking and cancellation suites.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 08-01 | Use documented 200/201/204 success statuses | Employer | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-02 | Use 400 for input validation | Project | Supertest validation cases and http.test.cjs malformed URL/JSON encoding regression (6e5d8d5 to 1941544) | PASS |
| 08-03 | Use 401 for missing or invalid authentication | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-04 | Use 403 for insufficient role or ownership | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-05 | Use 404 for missing resources | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-06 | Use 409 for business conflicts | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-07 | Use 429 for auth rate limiting | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-08 | Use 500 for unexpected storage failures | Project | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | PASS |
| 08-09 | Use 503 for transient DB connectivity | Project | Real refused connection yielded 500 before the adapter fix. http.test.cjs now expects 503 and a safe service-unavailable envelope (76640d8 to d242800). | PASS |
| 08-10 | Centralize HTTP error mapping | Project | http.test.cjs structured errors and domain-code assertions | PASS |
| 08-11 | Return stable code and readable message | Employer | http.test.cjs structured errors and domain-code assertions | PASS |
| 08-12 | Do not expose stack traces or SQL in public errors | Project | http.test.cjs structured errors and domain-code assertions | PASS |
| 08-13 | Strict validation and mass-assignment prevention | Project | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | PASS |
| 08-14 | Parameterized ORM and raw SQL access | Project | Source review: Prisma model APIs bind query data. shared.ts lockEvent uses a parameterized tagged template; reports/security-audit.md. | PASS |
| 08-15 | Restrict CORS origin and allowed headers | Project | app.ts configures a specific origin and allowed headers. See security-audit.md for the direct-API and same-origin ingress assumptions. | PASS |
| 08-16 | Restrict signing algorithm and token lifetime | Project | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | PASS |
| 08-17 | Configure Helmet headers | Project | app.ts applies Helmet to API routes and http.test.cjs checks nosniff. SEC-03 records Swagger header differences on the separate /docs route. | PASS |
| 08-18 | Limit request size | Project | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | PASS |
| 08-19 | Limit authentication attempts by client | Project | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | PASS |
| 08-20 | Use safe structured log fields | Project | Inspect the named allowlisted Pino fields in app.ts. Sampled runtime logs and the limits of the sample are recorded in reports/security-audit.md. | PASS |
| 08-21 | Do not record request payloads, tokens or authorization headers | Project | Allowlisted API log fields plus bounded log inspection in reports/security-audit.md. This covers application logs inspected, not arbitrary future infrastructure logs. | PASS |
| 08-22 | Provide liveness | Project | health and readiness expose a request ID and check the real database | PASS |
| 08-23 | Provide readiness that checks PostgreSQL | Project | health and readiness expose a request ID and check the real database | PASS |
| 08-24 | Expose a generated request correlation ID | Project | health and readiness expose a request ID and check the real database | PASS |
| 08-25 | Log method, route, status, request duration and safe error code | Project | app.ts uses a finish handler; 100 sample API records and secret checks are described in reports/security-audit.md. | PASS |
| 08-26 | Support graceful server shutdown | Project | Server entrypoint test and production container shutdown / restart in reports/e2e-compose.md | PASS |
| 08-27 | Environment-based secret and origin configuration | Project | Settings tests and production Compose environment checks | PASS |
| 08-28 | Generate OpenAPI request/response schemas, role and bearer descriptions, examples and errors for every mandatory route | Project | docs/openapi.yaml contains paths, schemas, security, role descriptions, examples and error responses. Chromium smoke renders Swagger through Nginx. | PASS |
| 08-29 | Document bearer storage and XSS trade-off | Project | [Design decisions](decisions.md); no auth cookie is used | PASS |
| 08-30 | Report actual dependency scan findings | Project | Independent package-path and advisory analysis in reports/security-audit.md; scans of the API runtime, development, web and browser runner are distinguished. | PASS |

## 10.1 Authentication interface (§§10.1, 11, 14.7)

UI `apps/web/src/auth/AuthPage.tsx`, `App.tsx`, `lib/api.ts`. POST register/login. Evidence in `apps/web/tests/auth.test.tsx` and `e2e/tests/booking.spec.ts` guest journey.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 10.1-01 | Registration page | Employer | Auth component tests and real browser guest flow | PASS |
| 10.1-02 | Login page | Employer | Auth component tests and real browser guest flow | PASS |
| 10.1-03 | Accessible labeled inputs | Project | Auth component tests and real browser guest flow | PASS |
| 10.1-04 | Inline validation | Project | Auth component tests and real browser guest flow | PASS |
| 10.1-05 | Password visibility toggle | Project | auth.test.tsx DOM interaction exercises the Show password button. | PASS |
| 10.1-06 | Friendly server errors | Project | Auth component tests and real browser guest flow | PASS |
| 10.1-07 | Redirect after sign-in | Project | Auth component tests and real browser guest flow | PASS |
| 10.1-08 | Session restore and logout | Project | Auth component tests and real browser guest flow | PASS |
| 10.1-09 | Disable submit while pending | Project | Inspect AuthPage.tsx submit disabled state, isSubmitting and mutation handling. | PASS |
| 10.1-10 | Prevent duplicate form submission | Project | AuthPage.tsx disables form submission while pending. This control does not establish server-side replay protection. | PARTIAL |
| 10.1-11 | Announce loading and error states | Project | AuthPage.tsx renders a pending submit label and an alert for errors. The login error has a component test; there is no manual screen-reader observation. | PARTIAL |

## 10.2 Discovery interface (§§10.2, 11, 14.7)

UI `apps/web/src/events/Discovery.tsx`, `Filters.tsx`, `components/Shared.tsx`. GET /api/events and /api/events/search. Evidence in `apps/web/tests/catalog.test.tsx` and `e2e/tests/booking.spec.ts`.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 10.2-01 | Responsive navigation | Employer | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-02 | Upcoming event cards | Employer | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-03 | Category indicators | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-04 | Local event time | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-05 | Venue | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-06 | Ticket price | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-07 | Available seats | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-08 | Sold-out label | Project | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-09 | Disabled booking action for sold-out and started events | Employer | catalog disables sold-out and started cards; sold-out Playwright journey | PASS |
| 10.2-10 | Name search | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-11 | Venue filter | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-12 | Category filter | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-13 | Start and end date controls | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-14 | Minimum and maximum price controls | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-15 | Clear all filters | Project | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-16 | Submit filters to backend search | Employer | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | PASS |
| 10.2-17 | Loading skeleton | Project | loading resolves into a recoverable API error; pagination component tests | PASS |
| 10.2-18 | Empty catalog state | Project | catalog.test.tsx applied search uses the backend and explains empty results | PASS |
| 10.2-19 | Readable API errors | Project | loading resolves into a recoverable API error; pagination component tests | PASS |
| 10.2-20 | Retry available | Project | loading resolves into a recoverable API error; pagination component tests | PASS |
| 10.2-21 | Responsive pagination | Project | catalog.test.tsx pagination fetches the requested page and exposes first and last boundaries; Shared.tsx Pager | PASS |

## 10.3 Booking interface (§§10.3, 11, 14.7)

UI `apps/web/src/events/BookingDialog.tsx`, `components/Shared.tsx`, `lib/api.ts`. POST /api/events/:id/book. Tests in `apps/web/tests/catalog.test.tsx`, `precision.test.ts`; guest, sold-out and mobile E2E scenarios.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 10.3-01 | Display event details | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-02 | Show availability | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-03 | Quantity selector | Employer | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-04 | Display unit price | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-05 | Calculate current estimated total | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-06 | Validate count | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-07 | Disable invalid or unavailable orders | Employer | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-08 | Send quantity only | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-09 | Show confirmation after server success | Employer | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-10 | Show booking reference and authoritative total | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-11 | Offer My Bookings navigation | Project | booking validates quantity, estimates cost and displays the server reference; browser guest journey | PASS |
| 10.3-12 | Refresh event inventory after success | Project | a rejected booking keeps the dialog open and refreshes inventory; guest journey | PASS |
| 10.3-13 | Refresh booking history after success | Project | a rejected booking keeps the dialog open and refreshes inventory; guest journey | PASS |
| 10.3-14 | Explain booking failure | Project | a rejected booking keeps the dialog open and refreshes inventory; guest journey | PASS |
| 10.3-15 | Refresh stale inventory on failure | Project | a rejected booking keeps the dialog open and refreshes inventory; guest journey | PASS |
| 10.3-16 | Allow corrected quantity after rejection | Project | a rejected booking keeps the dialog open and refreshes inventory; guest journey | PASS |
| 10.3-17 | Avoid duplicate purchase while pending | Project | BookingDialog.tsx disables submit while the mutation is pending. Network retries after an ambiguous commit can still place a second valid booking. | PARTIAL |
| 10.3-18 | Retain exact paise for full-range receipt and preview values | Project | highest-value ticket orders preserve every paisa in displayed prices | PASS |

## 10.4 History and administration (§§10.4–10.5, 14.7)

UI `apps/web/src/bookings/History.tsx`, `admin/Admin.tsx`, `admin/EventForm.tsx`. History/cancel and event-management endpoints. Tests in `apps/web/tests/management.test.tsx`, `catalog.test.tsx`; guest, admin and authorization browser journeys.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 10.4-01 | List confirmed bookings | Employer | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-02 | List cancelled bookings | Employer | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-03 | Show purchased event details | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-04 | Show booking reference | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-05 | Show ticket count and historical price | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-06 | Show booking date and status | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-07 | Require confirmation to cancel | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-08 | Disable cancellation of already-cancelled bookings | Employer | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-09 | Disable cancellation when the event has started | Employer | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-10 | Refresh booking history and catalog stock after cancellation | Project | history management component tests and guest booking/cancellation journey | PASS |
| 10.4-11 | Administrator dashboard | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-12 | Create an event | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-13 | Update an event | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-14 | Archive an event through confirmation | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-15 | Add seats | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-16 | Review event inventory | Project | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-17 | Restrict admin navigation and direct URL | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-18 | Hide admin actions from ordinary users | Employer | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-19 | Enforce roles independently at API | Project | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | PASS |
| 10.4-20 | Date/time controls | Project | management.test.tsx and administrator journey | PASS |
| 10.4-21 | Price, seat and category inputs | Project | management.test.tsx and administrator journey | PASS |
| 10.4-22 | Validate event form | Project | management.test.tsx and administrator journey | PASS |
| 10.4-23 | Surface API errors | Project | management.test.tsx and administrator journey | PASS |
| 10.4-24 | Confirm success and show changed inventory | Project | management.test.tsx and administrator journey | PASS |
| 10.4-25 | Present event-code conflict from server | Project | EventForm.tsx displays the API error. events.test.cjs covers server-side duplicate-code conflicts; the UI has no dedicated duplicate-code case. | PARTIAL |

## 11 Responsive design and accessibility (§§10–11, 14.8)

UI `apps/web/src/styles.css`, `components/Shared.tsx` and the feature components. Browser evidence [Playwright](../reports/e2e-playwright.json), `e2e/tests/booking.spec.ts`; images in [screenshots](screenshots/).

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 11-01 | Check mobile layout at 390 × 844 | Employer | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-02 | Check tablet layout at 768 × 1024 | Employer | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-03 | Check desktop layout at 1440 × 1000 | Employer | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-04 | Keyboard navigation and filtering | Project | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-05 | Keyboard operation of mobile booking dialog | Project | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-06 | Accessible dialog semantics | Project | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-07 | Check focus management | Project | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-08 | Run accessibility scan on critical flows | Project | Mobile keyboard scenario, desktop scenarios and axe scans | PASS |
| 11-09 | Use meaningful labels | Project | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | PASS |
| 11-10 | Semantic controls | Project | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | PASS |
| 11-11 | Visible focus | Project | styles.css :focus-visible supplies an outline; browser mobile case checks focus containment and restoration. | PASS |
| 11-12 | Text labels for status as well as color | Project | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | PASS |
| 11-13 | Meaningful error announcements | Project | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | PASS |
| 11-14 | Reduced-motion styling | Project | Inspect the prefers-reduced-motion rule in styles.css. Browser fixture sets reducedMotion; no motion-sensitive user study was performed. | PASS |
| 11-15 | Locally designed identity and assets | Project | Local CSS and screenshot assets can be inspected. These artifacts establish the shipped appearance, while authorship provenance also relies on development records. | PARTIAL |

## 13 Test-driven workflow and verification (§§13–16, 26, 28)

Commit pairs show test-before-feature ordering. The audit independently replayed the purchase pair. Integration cases run through Express and PostgreSQL. Component and browser tests have distinct responsibilities.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 13-01 | Registration red/green history | Employer | 39ffa27 → 841a3f8 | PASS |
| 13-02 | JWT and login red/green history | Employer | 42bad54 → 96a5c63 | PASS |
| 13-03 | Catalog creation red/green history | Employer | 2e87bf7 contains the red test but lacks the harness; 4c08d23 adds implementation. TQ-03 documents why exact-snapshot replay is limited. | PARTIAL |
| 13-04 | Catalog search red/green history | Employer | 93b2fbb → eee5f69 | PASS |
| 13-05 | Edit red/green history | Employer | 40655ad → 0318486 | PASS |
| 13-06 | Archive red/green history | Employer | 04a283b → 9e3155a | PASS |
| 13-07 | Seat addition and refactor red/green history | Employer | e486ad1 → bdaff24 → dce5aaa | PASS |
| 13-08 | Ticket purchase and concurrency red/green history | Employer | Identical purchase-test blob at 6489b1b and 0241951. Isolated replay yielded 11 red then 11 green cases; see reports/test-quality-audit.md. | PASS |
| 13-09 | Booking history red/green history | Employer | 16d5bb7 → b1543c9 | PASS |
| 13-10 | Cancellation red/green history | Employer | 687c479 → 173ccff | PASS |
| 13-11 | Admin provisioning red/green history | Employer | a09f968 → ccbd416 | PASS |
| 13-12 | Most expensive supported order red/green history | Employer | b594944 → 11537c0 | PASS |
| 13-13 | Real overlapping database operations | Project | apps/api/audit/inventory.audit.cjs uses a row-lock barrier and pg_stat_activity observer. reports/concurrency.md records observed waiting transactions and committed state. | PASS |
| 13-14 | Deterministic times, no sleeps for event boundaries | Project | harness, booking/cancellation/catalog suites, e2e/run.mjs | PASS |
| 13-15 | Isolated browser schemas | Project | harness, booking/cancellation/catalog suites, e2e/run.mjs | PASS |
| 13-16 | Local-only event_test harness with explicit guards | Project | tests/harness.cjs checks a local host and database name then clears fixtures; requires one isolated database per concurrently running suite process (TQ-02). | PASS |
| 13-17 | Assert committed rows, not just HTTP statuses | Project | harness, booking/cancellation/catalog suites, e2e/run.mjs | PASS |
| 13-18 | Exercise failure paths including rollback | Project | harness, booking/cancellation/catalog suites, e2e/run.mjs | PASS |
| 13-19 | Registration/login/search/book/history/cancel and restored availability | Project | [Five real browser scenarios](../reports/e2e-playwright.json) | PASS |
| 13-20 | Admin create/update/add seats/public visibility/archive | Project | [Five real browser scenarios](../reports/e2e-playwright.json) | PASS |
| 13-21 | Browser and API authorization for an ordinary user | Project | [Five real browser scenarios](../reports/e2e-playwright.json) | PASS |
| 13-22 | Sell final ticket, retain sold-out listing, reject another purchase | Project | [Five real browser scenarios](../reports/e2e-playwright.json) | PASS |
| 13-23 | Mobile navigation, filters, modal, keyboard and automated accessibility | Project | [Five real browser scenarios](../reports/e2e-playwright.json) | PASS |
| 13-24 | Independent review of backend, DB and concurrency | Project | reports/concurrency.md and reports/test-quality-audit.md document independent DB, rollback, test sensitivity and history checks. | PASS |
| 13-25 | Review transaction and ownership safety | Project | reports/security-audit.md, reports/concurrency.md and cancellation.test.cjs cover ownership decisions and the event-first locking policy. | PASS |
| 13-26 | Review test sensitivity with four controlled changes | Project | Four baseline controlled changes in reports/review.md. Independent audit attempted seven more changes; TQ-01 documents one survivor and the test strengthening. | PASS |
| 13-27 | Restore correct implementation and rerun affected suites | Project | [Independent review and mutation outcomes](../reports/review.md) | PASS |
| 13-28 | High-priority finding fixed and regression retained | Project | Loss of one paisa in maximum-size order; tested correction in 11537c0 | PASS |
| 13-29 | Should Have — backend line/statement ≥90%, branch ≥85%; frontend meaningful critical workflow coverage | Target | Measured reports in reports/final-verification.md. Targets are engineering goals; the employer requests meaningful high coverage without specifying numeric gates. | PASS |

## 21 Local infrastructure and release (§§21–24, 30)

Implementation `compose.yaml`, API and web Dockerfiles, `.env.example`, `.github/workflows/quality.yml`, `e2e/compose-smoke.mjs`. Service endpoints /health and /ready.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 21-01 | Multi-stage build for API and web | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-02 | PostgreSQL service and named persistent volume | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-03 | Private database container | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-04 | API and web service health checks | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-05 | Healthy-service startup dependencies | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-06 | Environment configured ports, origin and secrets | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-07 | Run migrations before API startup | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-08 | Explicit demo/admin seed | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-09 | Keep credentials outside image and repository | Project | Explicit Docker COPY allowlist and ignored local secrets; security-audit.md bounds the repository scan. | PASS |
| 21-10 | Committed lockfiles and npm ci | Project | Compose manifest, Dockerfiles, env example and seed script | PASS |
| 21-11 | Clean-clone local build, restart, persistence and shutdown | Project | Production builds, registration and booking history across container replacement in reports/e2e-compose.md | PASS |
| 21-12 | CI triggers for pushes and pull requests | Project | Inspect on: [push, pull_request] in .github/workflows/quality.yml. This checks configured triggers only. | PASS |
| 21-13 | Install locked dependencies | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-14 | Format check | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-15 | ESLint | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-16 | Strict TypeScript check | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-17 | API tests including a real database | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-18 | Frontend component tests | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-19 | Collect coverage | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-20 | Production API build | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-21 | Production frontend build | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-22 | Playwright E2E | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-23 | Upload reports | Project | Workflow configures upload-artifact on success or failure; actual GitHub artifact upload awaits a hosted run. | PARTIAL |
| 21-24 | Build Docker images | Project | GitHub Actions quality workflow and local commands | PASS |
| 21-25 | Fail on mandatory check errors | Project | Inspect quality.yml mandatory steps for failure propagation. Local commands ran; actual hosted gate behavior remains unobserved. | PASS |
| 21-26 | Optional — hosted CI execution | Optional | GitHub Actions has no observed hosted run. The local equivalent and its evidence are in reports/final-verification.md. | NOT VERIFIED |
| 21-27 | Optional — deploy only after green checks | Optional | No approved deployment target or authorized release. No continuous deployment workflow claimed. | NOT APPLICABLE |
| 21-28 | Optional — public HTTPS frontend, API, database and deployed journeys | Optional | No public HTTPS endpoint or deployed journey evidence. This is explicitly optional in the employer PDF. | NOT VERIFIED |
| 21-29 | Never publish unrestricted administrator credentials or incur charges without approval | Project | Audit observed only local provisioning and disposable services. No public administrator credentials or external paid resources were produced. | PASS |

## 25 Documentation, artifacts and submission (§§17–20, 25–27, 31–33)

Repository-level deliverables. The brief conditions the final submission bundle on committing all required work, including the complete original conversation archive.

| ID | Check | Source | Test case or evidence | Status |
| --- | --- | --- | --- | --- |
| 25-01 | Project overview and problem statement | Employer | README | PASS |
| 25-02 | User and administrator capabilities | Project | README and feature routes | PASS |
| 25-03 | Stack and architecture overview | Project | README and design decisions | PASS |
| 25-04 | Architecture diagram | Project | README | PASS |
| 25-05 | Database ER diagram | Project | README | PASS |
| 25-06 | Local prerequisites and environment variables | Employer | README and .env.example | PASS |
| 25-07 | Docker startup, migration, seed and restart | Employer | README and compose smoke | PASS |
| 25-08 | Non-Docker installation and startup | Employer | README | PASS |
| 25-09 | Secure administrator and demo provisioning | Project | README, seed.ts and seed.test.cjs | PASS |
| 25-10 | Tests and commands | Employer | README and reports | PASS |
| 25-11 | Coverage and actual results | Project | README and reports | PASS |
| 25-12 | API endpoint summary and OpenAPI instructions | Project | README, docs/openapi.yaml and docs/catalog.md | PASS |
| 25-13 | Authentication, authorization and token-storage trade-offs | Project | README and decisions | PASS |
| 25-14 | Booking transactions, deletion and historical prices | Project | README, decisions and review | PASS |
| 25-15 | Examples of genuine TDD and actual refactors | Project | Commit pairs in §13 above | PASS |
| 25-16 | CI versus optional CD status | Project | README and GitHub Actions workflow | PASS |
| 25-17 | Troubleshooting, limitations and reviewer access | Project | README | PASS |
| 25-18 | Explain architecture, concurrency, edge cases and limitations in interview notes | Project | docs/interview-notes.md links to the implementation, tests and actual red/green commits | PASS |
| 25-19 | Interview reflections reference actual evidence and personal actions require confirmation | Project | Interview notes distinguish recorded work from the candidate’s pending personal review | PASS |
| 25-20 | Exact My AI Usage heading and truthful contribution record | Employer | README contains the exact heading and tool/contribution disclosure. The candidate must personally supply the final reflection. | PARTIAL |
| 25-21 | Document AI roles, verification, actual mistakes and corrections | Employer | README AI section and reports/review.md describe the decimal bug and corrective tests. See the checklist for candidate-owned reflection. | PASS |
| 25-22 | Requirements matrix relates each rule to code/tests/evidence | Project | Crosswalk above maps employer requirements separately from detailed project checks. The body retains the 433 stable IDs and points to test evidence or its absence. | PASS |
| 25-23 | Login screenshot | Employer | [Captured from running app](screenshots/login.png) | PASS |
| 25-24 | Registration screenshot | Project | [Captured from running app](screenshots/registration.png) | PASS |
| 25-25 | Discovery dashboard screenshot | Employer | [Captured from running app](screenshots/discovery.png) | PASS |
| 25-26 | Live search results screenshot | Project | [Captured from running app](screenshots/search.png) | PASS |
| 25-27 | Booking dialog screenshot | Project | [Captured from running app](screenshots/booking-dialog.png) | PASS |
| 25-28 | Purchase confirmation screenshot | Project | [Captured from running app](screenshots/booking-confirmation.png) | PASS |
| 25-29 | My Bookings screenshot | Project | [Captured from running app](screenshots/my-bookings.png) | PASS |
| 25-30 | Cancelled reservation screenshot | Project | [Captured from running app](screenshots/cancelled-booking.png) | PASS |
| 25-31 | Administrator dashboard screenshot | Project | [Captured from running app](screenshots/admin.png) | PASS |
| 25-32 | Event creation screenshot | Project | [Captured from running app](screenshots/create-event.png) | PASS |
| 25-33 | Event update screenshot | Project | [Captured from running app](screenshots/update-event.png) | PASS |
| 25-34 | Add seats screenshot | Project | [Captured from running app](screenshots/add-seats.png) | PASS |
| 25-35 | Mobile dashboard screenshot | Project | [Captured from running app](screenshots/mobile-discovery.png) | PASS |
| 25-36 | Mobile booking dialog screenshot | Project | [Captured from running app](screenshots/mobile-booking.png) | PASS |
| 25-37 | Backend tests and coverage | Employer | Baseline backend-tests.json and backend-coverage.json; current audit execution and additional regressions are in reports/final-verification.md. | PASS |
| 25-38 | Frontend tests and coverage | Employer | reports/frontend-tests.txt and reports/frontend-coverage.json | PASS |
| 25-39 | Playwright report | Employer | [Playwright results](../reports/e2e-playwright.json), 5 passing browser journeys | PASS |
| 25-40 | Concurrency, actual pass/fail/skip and environment | Project | reports/concurrency.md and reports/summary.md | PASS |
| 25-41 | Build, lint and type checking evidence | Project | reports/api-checks.txt and reports/web-checks.txt | PASS |
| 25-42 | Execution date, commands and unresolved issues | Project | reports/final-verification.md records current runs and scope. reports/summary.md preserves the earlier development run. | PASS |
| 25-43 | Account for primary and all three workstream native conversation exports | Employer | prompts/ lacks complete original conversations from the primary session and all development and audit workstreams. See docs/ai-usage/README.md. | FAIL |
| 25-44 | Candidate confirms manual review and own changes before final disclosure | Employer | Candidate-owned review, interview readiness and reflection require Nitish’s own observations. | NOT VERIFIED |
| 25-45 | Do not publish without explicit approval | Project | No public repository or deployment claimed; publication reserved for candidate | PASS |
| 25-46 | Submission — valid public repository or verified Git bundle | Employer | No approved public repository link or final Git bundle link. Add genuine chat records and candidate reflection, commit them, then package and verify. | FAIL |
| 25-47 | Restore and inspect submission bundle, branch history and prompts | Employer | Await the actual final bundle. A clean-clone source run cannot verify an uncreated final bundle. | NOT VERIFIED |
