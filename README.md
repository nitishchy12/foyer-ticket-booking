# Foyer

Foyer is a full-stack event ticket desk for attendees and organisers. The central problem is selling a limited inventory while several attendees and administrators change it at once. Every confirmed ticket, price and cancellation is backed by PostgreSQL.

![Event discovery in the running application](docs/screenshots/discovery.png)

## Run with Docker

Install Docker Engine with Compose, Git and OpenSSL. From a fresh checkout in Bash, create the local environment file once. The command refuses to overwrite an existing file.

```bash
(umask 077; set -C; { echo "POSTGRES_PASSWORD=$(openssl rand -hex 32)"; echo "JWT_SECRET=$(openssl rand -hex 48)"; } > .env)
docker compose up --build -d --wait
docker compose exec api npm run seed -- --demo
```

Open [Foyer](http://localhost:8080/), register an attendee, and browse the six sample listings. Demo events are dated relative to their first insertion. Re-running the seed preserves inventory, event changes and archived listings. The database starts empty on a new volume. Schema migrations run at API startup. Configuration names and optional overrides are in [.env.example](.env.example).

To provision an administrator, use a new email address and enter a password of 12–128 characters at the prompt. The CLI reads the values from its environment. Rerunning it for an existing administrator preserves the original password. It rejects an existing attendee account.

```bash
read -rp 'Administrator email: ' ADMIN_EMAIL
read -rsp 'Administrator password: ' ADMIN_PASSWORD; echo
export ADMIN_EMAIL ADMIN_PASSWORD
docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD api npm run seed
unset ADMIN_PASSWORD ADMIN_EMAIL
```

Only Nginx listens on a host port. The API connects to PostgreSQL over the internal Compose network. `docker compose down` stops the stack and keeps the named database volume. `docker compose down -v` **deletes the database**. Keep the original PostgreSQL password when restarting an existing volume. Changing the JWT secret invalidates issued tokens.

## Run without Docker

Use Node 24.11 or later on the 24.x line, npm and PostgreSQL 16. Create a role with a password and grant it ownership of a development database (for example, use `createuser --pwprompt foyer` and `createdb --owner=foyer foyer` as a local PostgreSQL administrator). Place `DATABASE_URL=postgresql://foyer:<URL-encoded-password>@127.0.0.1:5432/foyer`, a generated `JWT_SECRET` and `WEB_ORIGIN=http://localhost:5173` in a local, ignored root `.env`. Use the default public schema. A lowercase PostgreSQL identifier in the URL’s `schema` parameter selects both the Prisma schema and the search path used by row locks.

```bash
npm ci --prefix apps/api
npm ci --prefix apps/web
npm run build --prefix apps/api
npm run migrate --prefix apps/api
npm run seed --prefix apps/api -- --demo
npm start --prefix apps/api
```

In another terminal run `npm run dev --prefix apps/web` and open the local URL printed by Vite. Its development proxy forwards `/api` to localhost:4000. Set `API_PROXY_TARGET` to change that destination. Set `PORT` to change the direct API port. For local administrator provisioning export the two variables above, run `npm run seed --prefix apps/api`, and unset them. For backend development `npm run dev --prefix apps/api` restarts the API after source changes.

## Architecture and responsibilities

```mermaid
flowchart LR
    Browser["React client"] --> Ingress["Nginx / Vite proxy"]
    Ingress --> API["Express · validation and authorization"]
    API --> Modules["Catalog, booking and account operations"]
    Modules --> Prisma["Prisma + pg adapter"]
    Prisma --> PG[("PostgreSQL")]
```

The browser uses React Router, TanStack Query, React Hook Form, Zod and Tailwind CSS. It restores the tab session after refresh, disables ineligible actions, and refreshes catalog and booking queries after mutations. React renders locally designed ticket art, category labels, inventory and local start times. Administrators manage inventory through the same API used by the customer interface.

The TypeScript modular monolith has one deployment and one relational transaction boundary. Catalog and booking operations coordinate on a PostgreSQL row lock. Prisma parameterizes application queries, including the explicit row lock. The API validates HTTP inputs, limits JSON size, applies Helmet, and uses Pino for request IDs, timings and error codes. It omits bodies, credentials and authorization headers from logs.

```mermaid
erDiagram
    USER ||--o{ BOOKING : owns
    EVENT ||--o{ BOOKING : fulfills
    USER {
        uuid id PK
        string email UK
        string role
        string passwordHash
    }
    EVENT {
        uuid id PK
        string eventCode UK
        timestamptz startsAt
        decimal ticketPrice
        int totalSeats
        int seatsAvailable
        timestamptz deletedAt
    }
    BOOKING {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        jsonb eventSnapshot
        int ticketCount
        decimal unitPrice
        decimal totalPrice
        string status
        timestamptz bookedAt
        timestamptz cancelledAt
    }
```

`totalSeats` records capacity. Booking and cancellation change only availability. Adding seats increments both fields, and a database check enforces `0 ≤ seatsAvailable ≤ totalSeats ≤ 1,000,000,000`. The reconciliation rule is `available + confirmed ticket count = total capacity`. Database constraints protect nonnegative prices, exact multiplication, normalized unique codes and emails, and the cancellation state. Foreign keys retain the user and event for every booking. [Schema](apps/api/prisma/schema.prisma) · [SQL migration](apps/api/prisma/migrations/202612110001_initial/migration.sql)

## API

Interactive documentation is at [Swagger UI through Compose](http://localhost:8080/docs/) or [Swagger UI through the direct API](http://localhost:4000/docs/). The contract includes payloads, responses, examples and errors. [OpenAPI file](docs/openapi.yaml)

| Method and path | Access | Outcome |
|---|---|---|
| POST /api/auth/register | Public | Ordinary user and signed access token |
| POST /api/auth/login | Public | Verified session |
| GET /api/events | Signed in | Upcoming catalog, including sold-out listings |
| GET /api/events/search | Signed in | Filtered, paginated catalog |
| POST /api/events | Admin | Create event and initial capacity |
| PUT /api/events/:id | Admin | Update supplied event attributes |
| DELETE /api/events/:id | Admin | Archive, retaining purchases |
| POST /api/events/:id/add-seats | Admin | Raise capacity and availability |
| POST /api/events/:id/book | Signed in | Purchase tickets and return receipt |
| GET /api/bookings/me | Signed in | Confirmed and cancelled purchases for current user |
| POST /api/bookings/:id/cancel | Owner | Cancel once and restore tickets |
| GET /health, GET /ready | Public | Liveness and database connectivity |

Search accepts `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `page` and `pageSize`. Filters use AND semantics. Text matching for name and venue is partial and case-insensitive. Date-only bounds cover the full UTC day, inclusive to millisecond precision. Offset timestamps give exact bounds. Events must start strictly after the current time. Results are ordered by start and ID with a default page size of 12 and maximum of 100. Invalid ranges return 400. [Catalog rules](docs/catalog.md)

Use `Authorization: Bearer <token>` on protected endpoints. Registration accepts name, email and password. The server trims and normalizes email and rejects unknown registration fields. Passwords are hashed with Argon2id, 19 MiB of memory, two iterations and parallelism one. Sessions have a one-hour expiry, an HS256 signature, a fixed issuer and audience, and a UUID subject. Each protected request loads the role from the database. Tokens live in sessionStorage, so an XSS flaw could expose one. Logout clears the browser session. A previously copied token remains usable until expiry or key rotation. The API uses no auth cookies. Compose enables one trusted proxy hop behind private ingress. Keep `TRUST_PROXY_HOPS=0` when clients can reach the API directly. [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

## How a purchase and cancellation stay consistent

A transaction locks the event with `SELECT ... FOR UPDATE`, then checks deletion, schedule and available seats. The service takes its clock reading **after acquiring the lock**. It decrements inventory and inserts the booking with its historical details, exact decimal unit price and total. Competing writes for the same event wait and inspect the latest committed state. Different events can proceed independently. PostgreSQL rolls both writes back on failure. [Purchase and cancellation code](apps/api/src/bookings.ts) · [PostgreSQL row locking](https://www.postgresql.org/docs/16/explicit-locking.html#LOCKING-ROWS)

Cancellation reads the immutable parent ID, acquires the same event lock, rereads the booking, and checks ownership, confirmed status and the event's current start. It marks the booking cancelled and increments seats in one transaction. Archiving hides the event and prevents new purchases. Eligible owners can still cancel. History shows the purchased schedule and price, and also receives the current start for cancellation eligibility. Values use INR decimal strings on the wire and TIMESTAMPTZ(3) for instants. [Design decisions](docs/decisions.md) · [Interview notes](docs/interview-notes.md)

## Verification

For the audit narrative and scorecard, see [reports/README.md](reports/README.md), which indexes two audit generations: the original pass in [reports/](reports/) and the resumed, more complete pass in [reports/final-audit/](reports/final-audit/). The figures below are the latest run, against the current `product-refinement` HEAD.

On December 13, 2026, all 99 backend tests, 31 frontend tests, 11 Chromium journeys and 42 independent PostgreSQL audit cases (contention, recovery, ledger reconciliation, functional contract) passed. The five-seat contention test persisted exactly five bookings and returned five conflicts across ten simultaneous buyers. A production Docker Compose build, boot and register-then-restart smoke test also passed, with data confirmed to survive the API container restart.

| Suite | Statements | Lines | Branches |
|---|---:|---:|---:|
| Backend | 94.18% | 94.49% | 91.66% |
| Frontend | 94.84% | 95.36% | 95.02% |

[Verification report](reports/summary.md) · [Concurrency results](reports/concurrency.md)

Use **dedicated disposable databases** for tests. The API integration suites clear the data in a local database named exactly `event_test`. Do not point them at personal or production data. Browser tests require a separate local `event_e2e` database whose role can create schemas. The test runners accept loopback and the local Compose service names `db` or `postgres`. Put the host and database in the URL authority and path. Each run creates and drops only its unique test schema. The integration harness can load local test credentials from a root `.env.test`. Migrations use the shell’s `DATABASE_URL`; export the matching test connection before running them.

```bash
# In the shell, export DATABASE_URL for event_test, JWT_SECRET and E2E_DATABASE_URL for event_e2e.
npm run build --prefix apps/api
npm run migrate --prefix apps/api
npm run format --prefix apps/api && npm run lint --prefix apps/api
npm run typecheck --prefix apps/api && npm run coverage --prefix apps/api
npm run format:check --prefix apps/web && npm run lint --prefix apps/web
npm run typecheck --prefix apps/web && npm run coverage --prefix apps/web
npm run build --prefix apps/web
npm ci --prefix e2e
(cd e2e && npx --no-install playwright install --with-deps chromium && npm test)
node e2e/compose-smoke.mjs --browser
```

The CI workflow runs on pushes and pull requests, creates disposable databases, runs the quality checks, exercises the browser, and uploads reports. A hosted Actions run requires a push. Live hosting requires an approved provider and persistent database. For a deployment, configure HTTPS at ingress, a restricted origin, runtime secrets, database backups and readiness checks. Apply the committed migration and verify attendee and admin journeys before sharing a URL. [Workflow](.github/workflows/) · [Measured results and limitations](reports/summary.md) · [Traceability matrix](docs/requirements-traceability.md)

## TDD evidence

Tests ran against absent behavior before its implementation on the assessment branch. The registration cases expected 201 or 400 and observed 404 in `39ffa27`. `841a3f8` made all seven pass. The purchase tests in `6489b1b` included ten users racing for five seats and failure of the second transactional write. They passed in `0241951`. The cancellation cases went red in `687c479` and passed in `173ccff`. Catalog refactoring in `dce5aaa` centralized visibility checks after create, update, delete and seat-addition suites were green. Inspect any pair with `git show <commit>` and `git log --reverse --format=full`.

## Screenshots

[Login](docs/screenshots/login.png) · [Registration](docs/screenshots/registration.png) · [Discovery](docs/screenshots/discovery.png) · [Search](docs/screenshots/search.png) · [Booking dialog](docs/screenshots/booking-dialog.png) · [Confirmation](docs/screenshots/booking-confirmation.png) · [My bookings](docs/screenshots/my-bookings.png) · [Cancelled receipt](docs/screenshots/cancelled-booking.png)

[Administrator dashboard](docs/screenshots/admin.png) · [Create event](docs/screenshots/create-event.png) · [Edit event](docs/screenshots/update-event.png) · [Add seats](docs/screenshots/add-seats.png) · [Mobile catalog](docs/screenshots/mobile-discovery.png) · [Mobile booking](docs/screenshots/mobile-booking.png)

From the December 13, 2026 Claude Code session: [Desktop discovery](docs/screenshots/discover-1440.png) · [390px discovery](docs/screenshots/discover-390.png) · [390px booking dialog](docs/screenshots/booking-dialog-390.png) · [390px confirmation](docs/screenshots/booking-success-390.png) · [390px bookings history](docs/screenshots/history-390.png) · [Desktop login](docs/screenshots/login-1440.png)

## My AI Usage

Nitish supplied the assessment requirements, tooling and working rules. Codex translated the brief into a matrix, designed the database and API, wrote tests and application code, ran the verification commands and drafted the documentation. Three Codex workstreams covered the catalog and database review, web application, and browser/infrastructure verification. Their findings and test runs are recorded in the development commits. Each AI-assisted commit identifies Codex in its body and co-author trailer.

Independent review caught a real high-value order that the initial tests missed. A purchase for 999,999,999 tickets at ₹9,999,999,999.99 returned HTTP 500 because the calculation lost one paisa before insertion. Commit `b594944` records the failing request, and `11537c0` uses local 32-digit precision for that multiplication. A separate component regression caught loss of display precision. This illustrates the value of testing generated code against both the actual database and the browser.

No personal code change, manual review or interview reflection by Nitish has been recorded. Nitish should add his own review and explain the transaction and pricing tests before submitting. The original assessment attachment is in [AI usage archive](docs/ai-usage/). The December 11–13 audit also used Codex specialist workstreams to review security, PostgreSQL contention, test sensitivity, browser behavior, CI and the employer brief. Two independent Chromium runs caught a repeat-confirmation bug despite the earlier green tests. The audit added real-database regression cases for purchases and seat additions. Original user-visible conversation exports and the candidate’s personal reflection are outstanding. [Archive inventory](docs/ai-usage/README.md) · [Personal review checklist](docs/personal-review-checklist.md) The repository is unpublished.

A separate December 13, 2026 session, run with Claude Code (Claude Sonnet 5), resumed this branch and found three further real defects through browser and component tests: a dropped booking response left the confirm button re-enterable even though the server had already committed the purchase; Back/reload silently discarded an applied catalog search; and a slow sign-in response could land after a newer registration and overwrite the just-created session. Each was reproduced, given a failing regression test, and fixed — commits `f0c6443` and `caf633e`. The same session independently re-ran the existing PostgreSQL concurrency/ledger/functional audits (unchanged, still pass), built and smoke-tested the production Docker Compose stack, mutation-tested the three new fixes by disabling each one in turn and confirming its regression test failed, and found and fixed a real 320px layout overflow plus a missing favicon. This paragraph is written by Claude, not Codex, to keep the two tools' attributions distinct.

## Troubleshooting

- Empty catalog after first startup? Run the demo seed or create a future event as an admin.
- A request returns 409? Inspect the stable error code for duplicate event code, insufficient seats, a started event or an already cancelled booking. Refresh the catalog before making another purchase.
- A tab returns to sign-in? The session expires after one hour. Sign in again.
- API fails readiness? Inspect `docker compose ps` and `docker compose logs api db`. Confirm the database credentials match the existing volume and migrations succeeded.
- Browser tests cannot start? Check that ports 4101 and 4175 are free and Chromium is installed with its OS dependencies.
- Submissions require original conversation records. Follow [the archive inventory](docs/ai-usage/README.md) before creating a final bundle or authorizing publication.

## Submission

After adding the original conversation exports, recording your own review and committing those changes on main, create the assessment bundle from the repository root. These commands include Git history, verify the archive and restore it into a temporary checkout.

```bash
git bundle create Nitish-Kumar-Choudhary.bundle --all
git bundle verify Nitish-Kumar-Choudhary.bundle
restored=$(mktemp -d)
git clone --branch main Nitish-Kumar-Choudhary.bundle "$restored/foyer"
git -C "$restored/foyer" fsck --full
git -C "$restored/foyer" ls-tree --name-only HEAD docs apps reports
```

The alternative is a public GitHub repository after candidate approval and an export privacy review. Hosted CI and an Internet-facing deployment have no recorded run or URL.
