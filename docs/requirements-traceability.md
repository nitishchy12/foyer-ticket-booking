# Requirements traceability

The section numbers refer to the [original assessment brief](../prompts/assessment.txt). Repeated acceptance criteria in §§14 and 30 point to the same executable evidence as the business rules. Each table names its implementation, endpoint, interface and tests. Individual rows inherit those references. All paths start at the repository root unless linked locally.

**Status.** Verified records an observed execution or inspected artifact. Implemented records a source-level check. Blocked identifies an external dependency. Optional identifies an unclaimed enhancement. The report summary records the final pipeline revision and totals.

**Priority.** Rows are Must Have unless marked Should Have or Optional. Coverage goals are targets. Hosted deployment and a hosted CI run are optional.

## 01 Foundation and ownership (§§1–4, 9, 16–18, 29, 34)

Implementation in Git history, workspace package manifests, lockfiles and [design decisions](decisions.md). No HTTP endpoint applies.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 01-01 | Fresh dedicated repository | Root commit `29b5fbd`, empty directory inspection and original attachment | Verified |
| 01-02 | Start after receiving the assessment | Root commit `29b5fbd`, empty directory inspection and original attachment | Verified |
| 01-03 | Inspect the directory before initialization | Root commit `29b5fbd`, empty directory inspection and original attachment | Verified |
| 01-04 | Preserve the original request | Root commit `29b5fbd`, empty directory inspection and original attachment | Verified |
| 01-05 | Record initial assumptions and a first failing-test plan | Root commit `29b5fbd`, empty directory inspection and original attachment | Verified |
| 01-06 | Original work without importing earlier personal or external repositories | Git history and documented development sequence | Verified |
| 01-07 | Do not modify unrelated repositories | Git history and documented development sequence | Verified |
| 01-08 | Genuine timestamps and unmodified history | Git history and documented development sequence | Verified |
| 01-09 | Commit real red tests before green implementations | Git history and documented development sequence | Verified |
| 01-10 | Keep feature work on a branch before integration | Git history and documented development sequence | Verified |
| 01-11 | Descriptive focused commits | Git history and documented development sequence | Verified |
| 01-12 | Disclose AI in commit bodies and co-author trailers | Git history and documented development sequence | Verified |
| 01-13 | Real PostgreSQL for persistent records | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-14 | Node 24 LTS and strict TypeScript | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-15 | Express, Prisma, Zod, Argon2id, JWT and Pino | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-16 | Jest and Supertest with a database harness | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-17 | React, Vite, Router, Query, Hook Form, Zod and Tailwind | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-18 | Vitest, Testing Library and Playwright | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-19 | Committed package locks and reproducible installs | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-20 | Feature-oriented modular monolith | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-21 | No external coordinators for inventory | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-22 | Deterministic test clock injection | Workspace manifests, TypeScript configuration, source imports and test harness | Verified |
| 01-23 | Prevent credential inclusion | Ignored environment files, generated ephemeral secrets, scoped test fixtures; see final audit | Implemented |
| 01-24 | Keep actual and candidate-attributed contributions distinct | [Conversation inventory](../prompts/README.md) and README AI section | Implemented |
| 01-25 | Preserve complete original AI tool exports for every session | Candidate must export the final user-visible conversation and workstream sessions | Blocked |
| 01-26 | Candidate personally reviews and explains submission | Only the candidate can confirm personal review and interview readiness | Blocked |

## 05.1 Authentication and provisioning (§§5.1, 12, 14.1)

API `apps/api/src/auth.ts`, `shared.ts`, `prisma/seed.ts`. POST /api/auth/register and /api/auth/login. UI `apps/web/src/auth/AuthPage.tsx`, `lib/api.ts`, `App.tsx`. Evidence in `apps/api/tests/auth.test.cjs`, `seed.test.cjs`, `http.test.cjs` and the browser guest journey.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.1-01 | Register with name, email and password | register normalizes email, hashes the password and returns only public user data | Verified |
| 05.1-02 | Normalize surrounding whitespace and email case | register normalizes email, hashes the password and returns only public user data | Verified |
| 05.1-03 | Store the Argon2id hash | register normalizes email, hashes the password and returns only public user data | Verified |
| 05.1-04 | Never return the hash | register normalizes email, hashes the password and returns only public user data | Verified |
| 05.1-05 | Registration returns only ordinary user fields and a signed token | register normalizes email, hashes the password and returns only public user data | Verified |
| 05.1-06 | Validate email address | reject invalid or privileged registration; strict required fields | Verified |
| 05.1-07 | Validate password length | reject invalid or privileged registration; strict required fields | Verified |
| 05.1-08 | Reject blank names | reject invalid or privileged registration; strict required fields | Verified |
| 05.1-09 | Reject malformed or missing credentials | reject invalid or privileged registration; strict required fields | Verified |
| 05.1-10 | Reject public role assignment | reject invalid or privileged registration; strict required fields | Verified |
| 05.1-11 | Enforce unique normalized emails in the database | duplicate registrations share one normalized identity | Verified |
| 05.1-12 | Valid credentials issue a token | valid credentials restore the public session; wrong credentials have a uniform error | Verified |
| 05.1-13 | Reject incorrect password | valid credentials restore the public session; wrong credentials have a uniform error | Verified |
| 05.1-14 | Reject unknown account | valid credentials restore the public session; wrong credentials have a uniform error | Verified |
| 05.1-15 | Return uniform credential errors | valid credentials restore the public session; wrong credentials have a uniform error | Verified |
| 05.1-16 | Reject absent authentication | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-17 | Reject invalid signatures | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-18 | Reject expired tokens | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-19 | Check expected algorithm | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-20 | Check issuer and audience | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-21 | Reject unknown subjects | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-22 | Authorize with the current stored role | protected API verifies signature, expiry, claims and current account | Verified |
| 05.1-23 | Seed an administrator without a public endpoint | admin provisioning is repeatable and never promotes an existing attendee | Verified |
| 05.1-24 | Never promote a pre-existing attendee | admin provisioning is repeatable and never promotes an existing attendee | Verified |
| 05.1-25 | Repeat provisioning safely | admin provisioning is repeatable and never promotes an existing attendee | Verified |
| 05.1-26 | Require a configured secure password for provisioning | Seed script validates password and email before writes | Implemented |
| 05.1-27 | Limit repeated auth requests with 429 and stable code | limits are per client through the explicitly configured ingress | Verified |
| 05.1-28 | Restore signed-in tab after refresh, clear session on logout or 401 | apps/web/src/lib/api.ts and App.tsx; browser guest journey | Implemented |

## 05.2a Event creation (§§5.2, 6, 14.2)

API `apps/api/src/events.ts`, Event table in `apps/api/prisma`. POST /api/events. UI `apps/web/src/admin/EventForm.tsx`. Tests in `apps/api/tests/events.test.cjs`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.2a-01 | Generate a unique event UUID | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-02 | Return the created event with status 201 | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-03 | Persist an uppercase trimmed event code | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-04 | Store name, venue and category | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-05 | Store explicit-offset event start as a UTC instant | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-06 | Persist INR price to two decimal places | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-07 | Store initial capacity and seats available | create an event persists normalized codes, exact prices, UTC instants and initial capacity | Verified |
| 05.2a-08 | Require bearer authentication | create an event requires authentication and an administrator | Verified |
| 05.2a-09 | Allow only administrators to create | create an event requires authentication and an administrator | Verified |
| 05.2a-10 | Enforce unique codes at database level | database uniqueness resolves simultaneous normalized duplicates | Verified |
| 05.2a-11 | Concurrent duplicate creation yields exactly one persistent event | database uniqueness resolves simultaneous normalized duplicates | Verified |
| 05.2a-12 | Expose stable DUPLICATE_EVENT_CODE conflict | database uniqueness resolves simultaneous normalized duplicates | Verified |
| 05.2a-13 | Require all mandatory fields | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-14 | Reject unsupported categories | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-15 | Reject invalid dates and missing offsets | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-16 | Reject negative, excessive and overprecision prices | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-17 | Reject negative, fractional, string and excessive seats | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-18 | Reject unknown attributes | requires all event attributes and parameterized rejects invalid cases | Verified |
| 05.2a-19 | Permit free and initially sold-out events | Validation schema minimums; sold-out listing fixture | Implemented |

## 05.2b Catalog changes (§§5.2, 7, 14.2, 14.5)

API `apps/api/src/events.ts`, `shared.ts`. PUT and DELETE /api/events/:id and POST /api/events/:id/add-seats. UI `apps/web/src/admin/Admin.tsx` and `EventForm.tsx`. Tests in `apps/api/tests/events.test.cjs`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.2b-01 | Apply only supplied editable fields | edits only supplied attributes and can retain its code | Verified |
| 05.2b-02 | Retain the same normalized event code | edits only supplied attributes and can retain its code | Verified |
| 05.2b-03 | Persist updated venue and price | edits only supplied attributes and can retain its code | Verified |
| 05.2b-04 | Reject a code owned by another event | refuses a duplicate code and changes nothing else | Verified |
| 05.2b-05 | Roll back all changes on a conflicting code | refuses a duplicate code and changes nothing else | Verified |
| 05.2b-06 | Reject empty updates | rejects edits to inventory, unknown fields, invalid values and empty updates | Verified |
| 05.2b-07 | Reject direct seat changes | rejects edits to inventory, unknown fields, invalid values and empty updates | Verified |
| 05.2b-08 | Reject direct capacity changes | rejects edits to inventory, unknown fields, invalid values and empty updates | Verified |
| 05.2b-09 | Reject invalid or privileged attributes | rejects edits to inventory, unknown fields, invalid values and empty updates | Verified |
| 05.2b-10 | Reject a revised start at the current instant | rejects edits to inventory, unknown fields, invalid values and empty updates | Verified |
| 05.2b-11 | Restrict updates to admins | enforces ownership of admin operations and validates identifiers | Verified |
| 05.2b-12 | Report invalid UUIDs | enforces ownership of admin operations and validates identifiers | Verified |
| 05.2b-13 | Report missing events | enforces ownership of admin operations and validates identifiers | Verified |
| 05.2b-14 | Restrict deletion to admins | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | Verified |
| 05.2b-15 | Hide archived events | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | Verified |
| 05.2b-16 | Keep archived row and deletion timestamp | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | Verified |
| 05.2b-17 | Reject edits and repeated deletion of archived rows | ordinary users cannot archive events; archiving hides the event, preserves it and rejects later edits | Verified |
| 05.2b-18 | Return 200 and updated inventory after an addition | simultaneous additions persist each increment in capacity and availability | Verified |
| 05.2b-19 | Serialize concurrent additions | simultaneous additions persist each increment in capacity and availability | Verified |
| 05.2b-20 | Increase capacity and availability by exactly the requested counts | simultaneous additions persist each increment in capacity and availability | Verified |
| 05.2b-21 | Accept only positive whole seat additions | rejects malformed seat additions without changing inventory | Verified |
| 05.2b-22 | Reject zero, negative, malformed, excessive and missing values | rejects malformed seat additions without changing inventory | Verified |
| 05.2b-23 | Preserve inventory after validation errors | rejects malformed seat additions without changing inventory | Verified |
| 05.2b-24 | Bound total capacity so cancellation can safely return outstanding seats | reserves enough integer space for outstanding tickets to be cancelled | Verified |
| 05.2b-25 | Enforce admin on additions | protects the route and rejects missing and deleted events | Verified |
| 05.2b-26 | Reject unauthenticated additions | protects the route and rejects missing and deleted events | Verified |
| 05.2b-27 | Reject additions to missing or archived events | protects the route and rejects missing and deleted events | Verified |

## 05.3 Discovery and search (§§5.2–5.3, 14.2)

API `apps/api/src/events.ts`. GET /api/events and /api/events/search. UI `apps/web/src/events/Discovery.tsx`, `Filters.tsx`. Tests in `apps/api/tests/events.test.cjs`. [Documented filter boundaries](catalog.md).

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.3-01 | Require authentication on catalog and search | authenticates both catalog endpoints | Verified |
| 05.3-02 | Return upcoming events by default | lists upcoming rows including sold-out, excludes removed and started events | Verified |
| 05.3-03 | Exclude past and exactly-started events | lists upcoming rows including sold-out, excludes removed and started events | Verified |
| 05.3-04 | Include sold-out upcoming events | lists upcoming rows including sold-out, excludes removed and started events | Verified |
| 05.3-05 | Exclude deleted events | lists upcoming rows including sold-out, excludes removed and started events | Verified |
| 05.3-06 | Deterministic order by start time and ID | stable page ordering breaks start-time ties by id | Verified |
| 05.3-07 | Page using bounded page size and number | stable page ordering breaks start-time ties by id | Verified |
| 05.3-08 | Keep metadata consistent with results | stable page ordering breaks start-time ties by id | Verified |
| 05.3-09 | Return an empty array past the last page | stable page ordering breaks start-time ties by id | Verified |
| 05.3-10 | Partial name search | partial name and venue are case insensitive and treat SQL wildcards as literal text | Verified |
| 05.3-11 | Partial venue search | partial name and venue are case insensitive and treat SQL wildcards as literal text | Verified |
| 05.3-12 | Match text case-insensitively | partial name and venue are case insensitive and treat SQL wildcards as literal text | Verified |
| 05.3-13 | Treat SQL pattern characters literally | partial name and venue are case insensitive and treat SQL wildcards as literal text | Verified |
| 05.3-14 | Filter category without case sensitivity | category and price filters work independently and in combination | Verified |
| 05.3-15 | Filter minimum price inclusively | category and price filters work independently and in combination | Verified |
| 05.3-16 | Filter maximum price inclusively | category and price filters work independently and in combination | Verified |
| 05.3-17 | Combine filters with AND | category and price filters work independently and in combination | Verified |
| 05.3-18 | Support a legitimate empty result | category and price filters work independently and in combination | Verified |
| 05.3-19 | Filter start date | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | Verified |
| 05.3-20 | Filter end date | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | Verified |
| 05.3-21 | Include both edges of instant ranges | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | Verified |
| 05.3-22 | Include the entire UTC day for date-only bounds | date-only end bounds cover the full UTC day; explicit instant bounds are inclusive | Verified |
| 05.3-23 | Reject inverted date ranges | rejects malformed filter or pagination, parameterized cases | Verified |
| 05.3-24 | Reject inverted price ranges | rejects malformed filter or pagination, parameterized cases | Verified |
| 05.3-25 | Reject invalid dates and price strings | rejects malformed filter or pagination, parameterized cases | Verified |
| 05.3-26 | Reject malformed pagination | rejects malformed filter or pagination, parameterized cases | Verified |
| 05.3-27 | Reject unknown filters and categories | rejects malformed filter or pagination, parameterized cases | Verified |
| 05.3-28 | Serve static search path and query the actual API from the frontend | both catalog endpoints and browser guest search journey | Verified |

## 05.4 Booking (§§5.4, 7, 14.3, 14.6)

API `apps/api/src/bookings.ts`, `shared.ts`; POST /api/events/:id/book. UI `apps/web/src/events/BookingDialog.tsx`. Tests in `apps/api/tests/bookings.test.cjs`, `events.test.cjs`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.4-01 | Require authentication | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-02 | Reject missing events | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-03 | Reject deleted events | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-04 | Reject a past event | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-05 | Reject the exact start boundary | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-06 | Refuse insufficient seats | missing, deleted, started and insufficient events cannot be booked | Verified |
| 05.4-07 | Reject zero tickets | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-08 | Reject negative tickets | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-09 | Reject fractional tickets | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-10 | Reject a missing ticket count | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-11 | Reject a string count | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-12 | Reject excessive ticket count | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-13 | Reject client-supplied order total | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-14 | Leave inventory and records unchanged on invalid input | invalid booking changes nothing, seven parameterized bodies | Verified |
| 05.4-15 | Book multiple tickets | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-16 | Allow purchase of exactly remaining inventory | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-17 | Reject further purchases of sold-out events | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-18 | Decrease inventory by exactly purchased quantity | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-19 | Persist booking ID, event and user IDs | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-20 | Store quantity, unit price and total | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-21 | Store confirmation status, bookedAt and cancellation state | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-22 | Return authoritative backend totals | exact inventory purchase stores the quantity and exact decimal price | Verified |
| 05.4-23 | Book a single ticket | ten distinct users contend for five seats | Verified |
| 05.4-24 | Unit price and total remain exact through supported maxima | large valid quantities retain every paisa at the upper price boundary; regression b594944 and fix 11537c0 | Verified |
| 05.4-25 | Avoid JavaScript floating point money operations | large valid quantities retain every paisa at the upper price boundary; regression b594944 and fix 11537c0 | Verified |
| 05.4-26 | Inventory deduction and booking insertion use the same transaction | failed booking insert rolls inventory deduction back | Verified |
| 05.4-27 | Roll back inventory on insertion failure | failed booking insert rolls inventory deduction back | Verified |
| 05.4-28 | Ten users can purchase only five available seats | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | Verified |
| 05.4-29 | Exactly five requests succeed and five conflict | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | Verified |
| 05.4-30 | Exactly five confirmed rows persist | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | Verified |
| 05.4-31 | Final stock is zero | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | Verified |
| 05.4-32 | Conflicts leave no booking record | ten distinct users contend for five seats: five purchases, five conflicts, zero seats | Verified |
| 05.4-33 | Serialize booking with administrator price changes | repricing and booking agree on one complete price snapshot | Verified |
| 05.4-34 | Serialize booking with archiving and reject later purchases | archiving and booking serialize into a valid inventory and history | Verified |
| 05.4-35 | Serialize booking with seat additions without lost updates | a booking overlapping a seat addition preserves both inventory changes | Verified |

## 05.5 History (§§5.5, 14.2–14.4)

API `apps/api/src/bookings.ts`; GET /api/bookings/me. UI `apps/web/src/bookings/History.tsx`. Tests in `apps/api/tests/history.test.cjs` and `cancellation.test.cjs`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.5-01 | Require authenticated history | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-02 | Only return current user bookings | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-03 | Return an empty list for a new user | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-04 | Return purchase-time event identity and details | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-05 | Keep prices unchanged after repricing | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-06 | Preserve purchased details following rescheduling or deletion | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-07 | Expose current start time for cancellation deadlines | history is owner-scoped and retains purchased details after catalog changes and removal | Verified |
| 05.5-08 | Include cancelled bookings | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.5-09 | Include cancellation timestamp and status | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.5-10 | Return quantity, booking time and confirmed status | exact inventory purchase stores the quantity and exact decimal price; history response serializer | Verified |

## 05.6 Cancellation (§§5.6, 7, 14.4, 14.6)

API `apps/api/src/bookings.ts`; POST /api/bookings/:id/cancel. UI `apps/web/src/bookings/History.tsx`. Tests in `apps/api/tests/cancellation.test.cjs`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 05.6-01 | Booking must exist | ownership, existence and authentication checks leave inventory untouched | Verified |
| 05.6-02 | Require a signed session | ownership, existence and authentication checks leave inventory untouched | Verified |
| 05.6-03 | Only its owner may cancel | ownership, existence and authentication checks leave inventory untouched | Verified |
| 05.6-04 | Failed ownership or existence checks leave seats unchanged | ownership, existence and authentication checks leave inventory untouched | Verified |
| 05.6-05 | Cancellation requires confirmed status | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-06 | Set status to CANCELLED | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-07 | Persist cancellation timestamp | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-08 | Retain booking record | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-09 | The same booking cannot be cancelled twice | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-10 | Concurrent cancellation returns seats exactly once | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-11 | Upcoming deleted events allow legitimate cancellation | owner can cancel a deleted upcoming event exactly once, and retain cancelled history | Verified |
| 05.6-12 | Refuse cancellation when event started | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | Verified |
| 05.6-13 | Refuse cancellation at the exact start | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | Verified |
| 05.6-14 | Do not change seats or status after cutoff | start boundary (0 milliseconds) and (-1 milliseconds) blocks cancellation | Verified |
| 05.6-15 | Concurrent purchases and cancellations preserve inventory and active ticket count | simultaneous booking and cancellation preserve the seat balance | Verified |
| 05.6-16 | Roll back status and timestamp if inventory restoration fails | failure restoring inventory rolls the status change back | Verified |

## 06 Storage and concurrency (§§6–7, 9)

Implementation `apps/api/prisma/schema.prisma`, `prisma/migrations/202612110001_initial/migration.sql`, `apps/api/src/shared.ts`, `events.ts`, `bookings.ts`. All event writes and booking endpoints. [Independent database review and controlled mutations](../reports/review.md).

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 06-01 | Users, Events and Bookings have UUID primary keys | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-02 | Booking references real users and events | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-03 | Foreign keys restrict deletion | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-04 | Enforce non-null mandatory fields | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-05 | Persist authenticated roles and booking statuses as constrained enums | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-06 | Enforce normalized email and code uniqueness | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-07 | Use nonnegative decimal unit prices | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-08 | Check total price equals stored unit price times quantity | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-09 | Require positive booking quantities | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-10 | Match cancellation status to timestamp | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-11 | Index upcoming catalog and owner history | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-12 | Store timestamps in PostgreSQL timestamptz(3) | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-13 | Database migrations reproducibly build schema | Migration applied to an empty PostgreSQL instance; migration SQL and model declarations inspected | Verified |
| 06-14 | Database independently enforces stock bounds and canonical codes | PostgreSQL independently rejects invalid inventory, price and noncanonical code | Verified |
| 06-15 | Lock event row with SELECT FOR UPDATE | [Review](../reports/review.md); competing requests and transaction rollback tests | Verified |
| 06-16 | Recheck eligibility after acquisition | [Review](../reports/review.md); competing requests and transaction rollback tests | Verified |
| 06-17 | Same lock order for booking, admin and cancellation writes | [Review](../reports/review.md); competing requests and transaction rollback tests | Verified |
| 06-18 | No process-local coordination | [Review](../reports/review.md); competing requests and transaction rollback tests | Verified |
| 06-19 | Protect historical details and current eligibility separately | [Review](../reports/review.md); competing requests and transaction rollback tests | Verified |

## 08 HTTP, logging and security (§§8, 12, 24)

Implementation in `apps/api/src/app.ts`, `server.ts`, `config.ts`, `auth.ts` and `shared.ts`. All endpoints. Cases in `apps/api/tests/http.test.cjs`, auth, event, booking and cancellation suites.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 08-01 | Use documented 200/201/204 success statuses | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-02 | Use 400 for input validation | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-03 | Use 401 for missing or invalid authentication | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-04 | Use 403 for insufficient role or ownership | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-05 | Use 404 for missing resources | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-06 | Use 409 for business conflicts | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-07 | Use 429 for auth rate limiting | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-08 | Use 500 for unexpected storage failures | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-09 | Use 503 for transient DB connectivity | Supertest endpoint assertions, rollback fixtures and connectivity errors use a retryable public response | Verified |
| 08-10 | Centralize HTTP error mapping | http.test.cjs structured errors and domain-code assertions | Verified |
| 08-11 | Return stable code and readable message | http.test.cjs structured errors and domain-code assertions | Verified |
| 08-12 | Do not expose stack traces or SQL in public errors | http.test.cjs structured errors and domain-code assertions | Verified |
| 08-13 | Strict validation and mass-assignment prevention | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-14 | Parameterized ORM and raw SQL access | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-15 | Restrict CORS origin and allowed headers | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-16 | Restrict signing algorithm and token lifetime | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-17 | Configure Helmet headers | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-18 | Limit request size | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-19 | Limit authentication attempts by client | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-20 | Use safe structured log fields | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-21 | Do not record request payloads, tokens or authorization headers | app.ts, auth.ts; invalid fields, signature checks, content-size and rate-limit tests | Verified |
| 08-22 | Provide liveness | health and readiness expose a request ID and check the real database | Verified |
| 08-23 | Provide readiness that checks PostgreSQL | health and readiness expose a request ID and check the real database | Verified |
| 08-24 | Expose a generated request correlation ID | health and readiness expose a request ID and check the real database | Verified |
| 08-25 | Log method, route, status, request duration and safe error code | app.ts and server.ts; startup and shutdown verification | Implemented |
| 08-26 | Support graceful server shutdown | Server entrypoint test and production container shutdown / restart in reports/e2e-compose.md | Verified |
| 08-27 | Environment-based secret and origin configuration | Settings tests and production Compose environment checks | Verified |
| 08-28 | Generate OpenAPI request/response schemas, role and bearer descriptions, examples and errors for every mandatory route | Validated YAML and Swagger rendered in production Chromium (reports/e2e-compose.md) | Verified |
| 08-29 | Document bearer storage and XSS trade-off | [Design decisions](decisions.md); no auth cookie is used | Verified |
| 08-30 | Report actual dependency scan findings | Full and production-only dependency scans in reports/summary.md | Verified |

## 10.1 Authentication interface (§§10.1, 11, 14.7)

UI `apps/web/src/auth/AuthPage.tsx`, `App.tsx`, `lib/api.ts`. POST register/login. Evidence in `apps/web/tests/auth.test.tsx` and `e2e/tests/booking.spec.ts` guest journey.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 10.1-01 | Registration page | Auth component tests and real browser guest flow | Verified |
| 10.1-02 | Login page | Auth component tests and real browser guest flow | Verified |
| 10.1-03 | Accessible labeled inputs | Auth component tests and real browser guest flow | Verified |
| 10.1-04 | Inline validation | Auth component tests and real browser guest flow | Verified |
| 10.1-05 | Password visibility toggle | Auth component tests and real browser guest flow | Verified |
| 10.1-06 | Friendly server errors | Auth component tests and real browser guest flow | Verified |
| 10.1-07 | Redirect after sign-in | Auth component tests and real browser guest flow | Verified |
| 10.1-08 | Session restore and logout | Auth component tests and real browser guest flow | Verified |
| 10.1-09 | Disable submit while pending | AuthPage form state and button attributes | Implemented |
| 10.1-10 | Prevent duplicate form submission | AuthPage form state and button attributes | Implemented |
| 10.1-11 | Announce loading and error states | AuthPage form state and button attributes | Implemented |

## 10.2 Discovery interface (§§10.2, 11, 14.7)

UI `apps/web/src/events/Discovery.tsx`, `Filters.tsx`, `components/Shared.tsx`. GET /api/events and /api/events/search. Evidence in `apps/web/tests/catalog.test.tsx` and `e2e/tests/booking.spec.ts`.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 10.2-01 | Responsive navigation | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-02 | Upcoming event cards | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-03 | Category indicators | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-04 | Local event time | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-05 | Venue | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-06 | Ticket price | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-07 | Available seats | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-08 | Sold-out label | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-09 | Disabled booking action for sold-out and started events | catalog disables sold-out and started cards; sold-out Playwright journey | Verified |
| 10.2-10 | Name search | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-11 | Venue filter | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-12 | Category filter | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-13 | Start and end date controls | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-14 | Minimum and maximum price controls | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-15 | Clear all filters | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-16 | Submit filters to backend search | applied search uses the backend; browser guest and mobile journeys; Filters.tsx | Verified |
| 10.2-17 | Loading skeleton | loading resolves into a recoverable API error; pagination component tests | Verified |
| 10.2-18 | Empty catalog state | loading resolves into a recoverable API error; pagination component tests | Verified |
| 10.2-19 | Readable API errors | loading resolves into a recoverable API error; pagination component tests | Verified |
| 10.2-20 | Retry available | loading resolves into a recoverable API error; pagination component tests | Verified |
| 10.2-21 | Responsive pagination | loading resolves into a recoverable API error; pagination component tests | Verified |

## 10.3 Booking interface (§§10.3, 11, 14.7)

UI `apps/web/src/events/BookingDialog.tsx`, `components/Shared.tsx`, `lib/api.ts`. POST /api/events/:id/book. Tests in `apps/web/tests/catalog.test.tsx`, `precision.test.ts`; guest, sold-out and mobile E2E scenarios.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 10.3-01 | Display event details | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-02 | Show availability | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-03 | Quantity selector | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-04 | Display unit price | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-05 | Calculate current estimated total | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-06 | Validate count | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-07 | Disable invalid or unavailable orders | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-08 | Send quantity only | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-09 | Show confirmation after server success | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-10 | Show booking reference and authoritative total | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-11 | Offer My Bookings navigation | booking validates quantity, estimates cost and displays the server reference; browser guest journey | Verified |
| 10.3-12 | Refresh event inventory after success | a rejected booking keeps the dialog open and refreshes inventory; guest journey | Verified |
| 10.3-13 | Refresh booking history after success | a rejected booking keeps the dialog open and refreshes inventory; guest journey | Verified |
| 10.3-14 | Explain booking failure | a rejected booking keeps the dialog open and refreshes inventory; guest journey | Verified |
| 10.3-15 | Refresh stale inventory on failure | a rejected booking keeps the dialog open and refreshes inventory; guest journey | Verified |
| 10.3-16 | Allow corrected quantity after rejection | a rejected booking keeps the dialog open and refreshes inventory; guest journey | Verified |
| 10.3-17 | Avoid duplicate purchase while pending | BookingDialog.tsx mutation state disables submission | Implemented |
| 10.3-18 | Retain exact paise for full-range receipt and preview values | highest-value ticket orders preserve every paisa in displayed prices | Verified |

## 10.4 History and administration (§§10.4–10.5, 14.7)

UI `apps/web/src/bookings/History.tsx`, `admin/Admin.tsx`, `admin/EventForm.tsx`. History/cancel and event-management endpoints. Tests in `apps/web/tests/management.test.tsx`, `catalog.test.tsx`; guest, admin and authorization browser journeys.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 10.4-01 | List confirmed bookings | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-02 | List cancelled bookings | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-03 | Show purchased event details | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-04 | Show booking reference | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-05 | Show ticket count and historical price | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-06 | Show booking date and status | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-07 | Require confirmation to cancel | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-08 | Disable cancellation of already-cancelled bookings | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-09 | Disable cancellation when the event has started | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-10 | Refresh booking history and catalog stock after cancellation | history management component tests and guest booking/cancellation journey | Verified |
| 10.4-11 | Administrator dashboard | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-12 | Create an event | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-13 | Update an event | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-14 | Archive an event through confirmation | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-15 | Add seats | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-16 | Review event inventory | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-17 | Restrict admin navigation and direct URL | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-18 | Hide admin actions from ordinary users | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-19 | Enforce roles independently at API | administrator creates, edits, increases capacity and archives an event; ordinary attendees cannot reach event administration | Verified |
| 10.4-20 | Date/time controls | management.test.tsx and administrator journey | Verified |
| 10.4-21 | Price, seat and category inputs | management.test.tsx and administrator journey | Verified |
| 10.4-22 | Validate event form | management.test.tsx and administrator journey | Verified |
| 10.4-23 | Surface API errors | management.test.tsx and administrator journey | Verified |
| 10.4-24 | Confirm success and show changed inventory | management.test.tsx and administrator journey | Verified |
| 10.4-25 | Present event-code conflict from server | EventForm.tsx renders API mutation message; server duplicate conflict has a dedicated test | Implemented |

## 11 Responsive design and accessibility (§§10–11, 14.8)

UI `apps/web/src/styles.css`, `components/Shared.tsx` and the feature components. Browser evidence [Playwright](../reports/e2e-playwright.json), `e2e/tests/booking.spec.ts`; images in [screenshots](screenshots/).

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 11-01 | Check mobile layout at 390 × 844 | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-02 | Check tablet layout at 768 × 1024 | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-03 | Check desktop layout at 1440 × 1000 | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-04 | Keyboard navigation and filtering | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-05 | Keyboard operation of mobile booking dialog | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-06 | Accessible dialog semantics | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-07 | Check focus management | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-08 | Run accessibility scan on critical flows | Mobile keyboard scenario, desktop scenarios and axe scans | Verified |
| 11-09 | Use meaningful labels | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-10 | Semantic controls | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-11 | Visible focus | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-12 | Text labels for status as well as color | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-13 | Meaningful error announcements | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-14 | Reduced-motion styling | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |
| 11-15 | Locally designed identity and assets | Accessibility scans on sign-in, admin, mobile catalog and dialog; source inspection. This covers the scanned screens. | Verified |

## 13 Test-driven workflow and verification (§§13–16, 26, 28)

Git commit pairs show executed red and green cycles. Integration cases run through Express and PostgreSQL. Component and browser tests have distinct responsibilities.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 13-01 | Registration red/green history | 39ffa27 → 841a3f8 | Verified |
| 13-02 | JWT and login red/green history | 42bad54 → 96a5c63 | Verified |
| 13-03 | Catalog creation red/green history | 2e87bf7 → 4c08d23 | Verified |
| 13-04 | Catalog search red/green history | 93b2fbb → eee5f69 | Verified |
| 13-05 | Edit red/green history | 40655ad → 0318486 | Verified |
| 13-06 | Archive red/green history | 04a283b → 9e3155a | Verified |
| 13-07 | Seat addition and refactor red/green history | e486ad1 → bdaff24 → dce5aaa | Verified |
| 13-08 | Ticket purchase and concurrency red/green history | 6489b1b → 0241951 | Verified |
| 13-09 | Booking history red/green history | 16d5bb7 → b1543c9 | Verified |
| 13-10 | Cancellation red/green history | 687c479 → 173ccff | Verified |
| 13-11 | Admin provisioning red/green history | a09f968 → ccbd416 | Verified |
| 13-12 | Most expensive supported order red/green history | b594944 → 11537c0 | Verified |
| 13-13 | Real overlapping database operations | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-14 | Deterministic times, no sleeps for event boundaries | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-15 | Isolated browser schemas | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-16 | Local-only event_test harness with explicit guards | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-17 | Assert committed rows, not just HTTP statuses | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-18 | Exercise failure paths including rollback | harness, booking/cancellation/catalog suites, e2e/run.mjs | Verified |
| 13-19 | Registration/login/search/book/history/cancel and restored availability | [Five real browser scenarios](../reports/e2e-playwright.json) | Verified |
| 13-20 | Admin create/update/add seats/public visibility/archive | [Five real browser scenarios](../reports/e2e-playwright.json) | Verified |
| 13-21 | Browser and API authorization for an ordinary user | [Five real browser scenarios](../reports/e2e-playwright.json) | Verified |
| 13-22 | Sell final ticket, retain sold-out listing, reject another purchase | [Five real browser scenarios](../reports/e2e-playwright.json) | Verified |
| 13-23 | Mobile navigation, filters, modal, keyboard and automated accessibility | [Five real browser scenarios](../reports/e2e-playwright.json) | Verified |
| 13-24 | Independent review of backend, DB and concurrency | [Independent review and mutation outcomes](../reports/review.md) | Verified |
| 13-25 | Review transaction and ownership safety | [Independent review and mutation outcomes](../reports/review.md) | Verified |
| 13-26 | Review test sensitivity with four controlled changes | [Independent review and mutation outcomes](../reports/review.md) | Verified |
| 13-27 | Restore correct implementation and rerun affected suites | [Independent review and mutation outcomes](../reports/review.md) | Verified |
| 13-28 | High-priority finding fixed and regression retained | Loss of one paisa in maximum-size order; tested correction in 11537c0 | Verified |
| 13-29 | Should Have — backend line/statement ≥90%, branch ≥85%; frontend meaningful critical workflow coverage | Measured percentages by layer in reports/summary.md and the two coverage JSON files | Verified |

## 21 Local infrastructure and release (§§21–24, 30)

Implementation `compose.yaml`, API and web Dockerfiles, `.env.example`, `.github/workflows/quality.yml`, `e2e/compose-smoke.mjs`. Service endpoints /health and /ready.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 21-01 | Multi-stage build for API and web | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-02 | PostgreSQL service and named persistent volume | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-03 | Private database container | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-04 | API and web service health checks | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-05 | Healthy-service startup dependencies | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-06 | Environment configured ports, origin and secrets | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-07 | Run migrations before API startup | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-08 | Explicit demo/admin seed | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-09 | Keep credentials outside image and repository | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-10 | Committed lockfiles and npm ci | Compose manifest, Dockerfiles, env example and seed script | Implemented |
| 21-11 | Clean-clone local build, restart, persistence and shutdown | Production builds, registration and booking history across container replacement in reports/e2e-compose.md | Verified |
| 21-12 | CI triggers for pushes and pull requests | GitHub Actions quality workflow and local commands | Implemented |
| 21-13 | Install locked dependencies | GitHub Actions quality workflow and local commands | Implemented |
| 21-14 | Format check | GitHub Actions quality workflow and local commands | Implemented |
| 21-15 | ESLint | GitHub Actions quality workflow and local commands | Implemented |
| 21-16 | Strict TypeScript check | GitHub Actions quality workflow and local commands | Implemented |
| 21-17 | API tests including a real database | GitHub Actions quality workflow and local commands | Implemented |
| 21-18 | Frontend component tests | GitHub Actions quality workflow and local commands | Implemented |
| 21-19 | Collect coverage | GitHub Actions quality workflow and local commands | Implemented |
| 21-20 | Production API build | GitHub Actions quality workflow and local commands | Implemented |
| 21-21 | Production frontend build | GitHub Actions quality workflow and local commands | Implemented |
| 21-22 | Playwright E2E | GitHub Actions quality workflow and local commands | Implemented |
| 21-23 | Upload reports | GitHub Actions quality workflow and local commands | Implemented |
| 21-24 | Build Docker images | GitHub Actions quality workflow and local commands | Implemented |
| 21-25 | Fail on mandatory check errors | GitHub Actions quality workflow and local commands | Implemented |
| 21-26 | Optional — hosted CI execution | Workflow requires authorized push and an actual GitHub run | Optional |
| 21-27 | Optional — deploy only after green checks | Continuous deployment depends on authorized hosting and deployment credentials | Optional |
| 21-28 | Optional — public HTTPS frontend, API, database and deployed journeys | No verified public deployment URL; see handoff | Optional |
| 21-29 | Never publish unrestricted administrator credentials or incur charges without approval | Environment-based admin seed; local-only reviewer procedure | Implemented |

## 25 Documentation, artifacts and submission (§§17–20, 25–27, 31–33)

Repository-level deliverables. The brief conditions the final submission bundle on committing all required work, including the complete original conversation archive.

| ID | Requirement | Test case or evidence | Status |
| --- | --- | --- | --- |
| 25-01 | Project overview and problem statement | README | Implemented |
| 25-02 | User and administrator capabilities | README and feature routes | Implemented |
| 25-03 | Stack and architecture overview | README and design decisions | Implemented |
| 25-04 | Architecture diagram | README | Implemented |
| 25-05 | Database ER diagram | README | Implemented |
| 25-06 | Local prerequisites and environment variables | README and .env.example | Implemented |
| 25-07 | Docker startup, migration, seed and restart | README and compose smoke | Implemented |
| 25-08 | Non-Docker installation and startup | README | Implemented |
| 25-09 | Secure administrator and demo provisioning | README, seed.ts and seed.test.cjs | Implemented |
| 25-10 | Tests and commands | README and reports | Implemented |
| 25-11 | Coverage and actual results | README and reports | Implemented |
| 25-12 | API endpoint summary and OpenAPI instructions | README, docs/openapi.yaml and docs/catalog.md | Implemented |
| 25-13 | Authentication, authorization and token-storage trade-offs | README and decisions | Implemented |
| 25-14 | Booking transactions, deletion and historical prices | README, decisions and review | Implemented |
| 25-15 | Examples of genuine TDD and actual refactors | Commit pairs in §13 above | Implemented |
| 25-16 | CI versus optional CD status | README and GitHub Actions workflow | Implemented |
| 25-17 | Troubleshooting, limitations and reviewer access | README | Implemented |
| 25-18 | Explain architecture, concurrency, edge cases and limitations in interview notes | docs/interview-notes.md links to the implementation, tests and actual red/green commits | Verified |
| 25-19 | Interview reflections reference actual evidence and personal actions require confirmation | Interview notes distinguish recorded work from the candidate’s pending personal review | Verified |
| 25-20 | Exact My AI Usage heading and truthful contribution record | README | Implemented |
| 25-21 | Document AI roles, verification, actual mistakes and corrections | README and reports/review.md | Implemented |
| 25-22 | Requirements matrix relates each rule to code/tests/evidence | This matrix and the original brief | Implemented |
| 25-23 | Login screenshot | [Captured from running app](screenshots/login.png) | Verified |
| 25-24 | Registration screenshot | [Captured from running app](screenshots/registration.png) | Verified |
| 25-25 | Discovery dashboard screenshot | [Captured from running app](screenshots/discovery.png) | Verified |
| 25-26 | Live search results screenshot | [Captured from running app](screenshots/search.png) | Verified |
| 25-27 | Booking dialog screenshot | [Captured from running app](screenshots/booking-dialog.png) | Verified |
| 25-28 | Purchase confirmation screenshot | [Captured from running app](screenshots/booking-confirmation.png) | Verified |
| 25-29 | My Bookings screenshot | [Captured from running app](screenshots/my-bookings.png) | Verified |
| 25-30 | Cancelled reservation screenshot | [Captured from running app](screenshots/cancelled-booking.png) | Verified |
| 25-31 | Administrator dashboard screenshot | [Captured from running app](screenshots/admin.png) | Verified |
| 25-32 | Event creation screenshot | [Captured from running app](screenshots/create-event.png) | Verified |
| 25-33 | Event update screenshot | [Captured from running app](screenshots/update-event.png) | Verified |
| 25-34 | Add seats screenshot | [Captured from running app](screenshots/add-seats.png) | Verified |
| 25-35 | Mobile dashboard screenshot | [Captured from running app](screenshots/mobile-discovery.png) | Verified |
| 25-36 | Mobile booking dialog screenshot | [Captured from running app](screenshots/mobile-booking.png) | Verified |
| 25-37 | Backend tests and coverage | reports/backend-tests.json and reports/backend-coverage.json | Verified |
| 25-38 | Frontend tests and coverage | reports/frontend-tests.txt and reports/frontend-coverage.json | Verified |
| 25-39 | Playwright report | [Playwright results](../reports/e2e-playwright.json), 5 passing browser journeys | Verified |
| 25-40 | Concurrency, actual pass/fail/skip and environment | reports/concurrency.md and reports/summary.md | Verified |
| 25-41 | Build, lint and type checking evidence | reports/api-checks.txt and reports/web-checks.txt | Verified |
| 25-42 | Execution date, commands and unresolved issues | Measured commands, environment and limitations in reports/summary.md | Verified |
| 25-43 | Account for primary and all three workstream native conversation exports | [Original request and export inventory](../prompts/README.md) | Blocked |
| 25-44 | Candidate confirms manual review and own changes before final disclosure | [Export inventory](../prompts/README.md) and README | Blocked |
| 25-45 | Do not publish without explicit approval | No public repository or deployment claimed; publication reserved for candidate | Verified |
| 25-46 | Submission — valid public repository or verified Git bundle | Await original conversation exports and candidate confirmation before final bundle; see README | Blocked |
| 25-47 | Restore and inspect submission bundle, branch history and prompts | Run git bundle verify and clone after committing complete archive | Blocked |
