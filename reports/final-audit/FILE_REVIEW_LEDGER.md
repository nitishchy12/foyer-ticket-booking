# File review ledger

173 unique repository-owned paths in the final branch, including this ledger. Recovery began with 113. The review covered the handwritten API, UI, tests, SQL, infrastructure, AI conversation archive inventory/redaction and current evidence. Generated lockfiles, screenshots, AI session JSONL records and historical reports were verified by provenance, structured parsing, integrity or execution as indicated. For historical binaries the recorded dimensions and PNG header checks concern artifact integrity; current browser behavior is established by the browser runs. The local private environment files (`.env`, `.env.test`, `.env.e2e`) were checked locally for ignored status (`0600`) and secret isolation. Values are omitted. Installed packages, build output and Git internals fall outside the tracked inventory.

The open column names residual limitations or points to the report that states them. A dash means no outstanding finding was recorded against that path. [Defect history](DEFECT_AND_FIX_LEDGER.md) · [Operational findings](SECURITY_AUDIT.md) · [Candidate requirements](SUBMISSION_CHECKLIST.md)

| Repository path | Inspection or verification | Open / scope |
|---|---|---|
| [.dockerignore](../../.dockerignore) | Allowlisted production build inputs and excluded local secrets | — |
| [.env.example](../../.env.example) | Template, public origins and blank secret fields | — |
| [.github/workflows/quality.yml](../../.github/workflows/quality.yml) | Scoped permissions, generated CI credentials, failure propagation and artifacts | Hosted run unverified |
| [.gitignore](../../.gitignore) | Local credentials, dependency, bundle, test and build exclusions | — |
| [README.md](../../README.md) | Local setup, screenshots, standard commands, AI attribution and submission route | Candidate reflection and archive |
| [apps/api/Dockerfile](../../apps/api/Dockerfile) | Multi-stage install/build/prune, nonroot runtime, migration on startup | Mutable base and apt packages |
| [apps/api/audit/functional.audit.cjs](../../apps/api/audit/functional.audit.cjs) | 30 public-contract input and persistence cases | Bounded local outcomes |
| [apps/api/audit/inventory.audit.cjs](../../apps/api/audit/inventory.audit.cjs) | Independent PG waiters and committed inventory across six races | Bounded local outcomes |
| [apps/api/audit/ledger.audit.cjs](../../apps/api/audit/ledger.audit.cjs) | Randomized command-by-command inventory/receipt ledger oracle (3 seeds) | Bounded local outcomes |
| [apps/api/audit/performance.audit.cjs](../../apps/api/audit/performance.audit.cjs) | Fixture preconditions, real HTTP workload, SQL plans and verification | Bounded local outcomes |
| [apps/api/audit/recovery.audit.cjs](../../apps/api/audit/recovery.audit.cjs) | Final ticket, timeout, process interruption and retry invariants | Bounded local outcomes |
| [apps/api/eslint.config.mjs](../../apps/api/eslint.config.mjs) | Server lint configuration and coverage of source and test paths | — |
| [apps/api/jest.config.cjs](../../apps/api/jest.config.cjs) | Jest selection, coverage and serial DB assumptions | — |
| [apps/api/package-lock.json](../../apps/api/package-lock.json) | npm v3 lock; 699 entries, tarball integrity and clean install | API dev advisories |
| [apps/api/package.json](../../apps/api/package.json) | Runtime/development dependencies, engines and executable scripts | — |
| [apps/api/prisma.config.ts](../../apps/api/prisma.config.ts) | Migration and connection configuration | — |
| [apps/api/prisma/migrations/202612110001_initial/migration.sql](../../apps/api/prisma/migrations/202612110001_initial/migration.sql) | DDL checks, relationships, index or additive validation and deploy | — |
| [apps/api/prisma/migrations/202612130001_finite_money/migration.sql](../../apps/api/prisma/migrations/202612130001_finite_money/migration.sql) | DDL checks, relationships, index or additive validation and deploy | Fail-closed for legacy invalid values; remediation documented |
| [apps/api/prisma/migrations/migration_lock.toml](../../apps/api/prisma/migrations/migration_lock.toml) | PostgreSQL migration provider | — |
| [apps/api/prisma/schema.prisma](../../apps/api/prisma/schema.prisma) | Types, referential constraints, persisted model and required indexes | — |
| [apps/api/src/app.ts](../../apps/api/src/app.ts) | Middleware order, JSON limit, stable errors, positive and failed readiness probes | In-process deployment assumptions |
| [apps/api/src/auth.ts](../../apps/api/src/auth.ts) | Sign-in, hashed credentials, session signing and per-request current role | Process-local rate limit |
| [apps/api/src/bookings.ts](../../apps/api/src/bookings.ts) | Snapshot precision, owner/time/state checks and parent lock on both writes | Unbounded private history; ambiguous post-commit purchase retry |
| [apps/api/src/config.ts](../../apps/api/src/config.ts) | URL, secret validation and schema-aware pool construction | — |
| [apps/api/src/events.ts](../../apps/api/src/events.ts) | Search, date/price bounds, archive, admin mutations and capacity invariant | Substring filtering and offset costs at scale |
| [apps/api/src/seed.ts](../../apps/api/src/seed.ts) | Idempotent demo and private administrator provisioning | — |
| [apps/api/src/server.ts](../../apps/api/src/server.ts) | Listener lifecycle, signal handling, docs mount and health behavior | Docs headers weaker than SPA |
| [apps/api/src/shared.ts](../../apps/api/src/shared.ts) | Current role guard, typed public errors and parameterized event row lock | — |
| [apps/api/tests/auth.test.cjs](../../apps/api/tests/auth.test.cjs) | Fixture lifecycle and test assertions for auth | — |
| [apps/api/tests/bookings.test.cjs](../../apps/api/tests/bookings.test.cjs) | Fixture lifecycle and test assertions for bookings | — |
| [apps/api/tests/cancellation.test.cjs](../../apps/api/tests/cancellation.test.cjs) | Fixture lifecycle and test assertions for cancellation | — |
| [apps/api/tests/events.test.cjs](../../apps/api/tests/events.test.cjs) | Fixture lifecycle and test assertions for events | — |
| [apps/api/tests/harness.cjs](../../apps/api/tests/harness.cjs) | Fixture lifecycle and test assertions for harness | Exclusive test database required |
| [apps/api/tests/history.test.cjs](../../apps/api/tests/history.test.cjs) | Fixture lifecycle and test assertions for history | — |
| [apps/api/tests/http.test.cjs](../../apps/api/tests/http.test.cjs) | Fixture lifecycle and test assertions for http | — |
| [apps/api/tests/monetary-constraints.test.cjs](../../apps/api/tests/monetary-constraints.test.cjs) | Fixture lifecycle and test assertions for monetary constraints | — |
| [apps/api/tests/seed.test.cjs](../../apps/api/tests/seed.test.cjs) | Fixture lifecycle and test assertions for seed | — |
| [apps/api/tests/unit/credentials.test.cjs](../../apps/api/tests/unit/credentials.test.cjs) | Fixture lifecycle and test assertions for credentials | — |
| [apps/api/tsconfig.json](../../apps/api/tsconfig.json) | Type checks, output and module resolution | — |
| [apps/web/.prettierignore](../../apps/web/.prettierignore) | Formatting scope and generated-output exclusions | — |
| [apps/web/Dockerfile](../../apps/web/Dockerfile) | Vite compilation and Nginx runtime assets | Mutable base; root Nginx master |
| [apps/web/eslint.config.js](../../apps/web/eslint.config.js) | Client lint and hooks checks | — |
| [apps/web/index.html](../../apps/web/index.html) | SPA HTML entry and asset path | — |
| [apps/web/nginx.conf](../../apps/web/nginx.conf) | History fallback, API proxy, headers and trusted address forwarding | Swagger header coverage |
| [apps/web/package-lock.json](../../apps/web/package-lock.json) | npm v3 lock; 298 entries, tarball integrity and clean install | — |
| [apps/web/package.json](../../apps/web/package.json) | Runtime/development dependencies, engines and executable scripts | — |
| [apps/web/src/App.tsx](../../apps/web/src/App.tsx) | Routes, session restoration, role gating and navigation | — |
| [apps/web/src/admin/Admin.tsx](../../apps/web/src/admin/Admin.tsx) | Admin management, inventory dialogs and pending state | — |
| [apps/web/src/admin/EventForm.tsx](../../apps/web/src/admin/EventForm.tsx) | Catalog writes, editor validation and retry protection | — |
| [apps/web/src/auth/AuthPage.tsx](../../apps/web/src/auth/AuthPage.tsx) | Registration and login validation, single pending action | — |
| [apps/web/src/bookings/History.tsx](../../apps/web/src/bookings/History.tsx) | Private receipts, cancellation eligibility, stale errors and retry | Unpaginated private history |
| [apps/web/src/bookings/purchaseReview.ts](../../apps/web/src/bookings/purchaseReview.ts) | Tab-scoped uncertain purchase acknowledgement key helpers | Tab-local recovery only |
| [apps/web/src/components/Shared.tsx](../../apps/web/src/components/Shared.tsx) | Native dialog, focus restoration, accessibility, clocks and pagination | — |
| [apps/web/src/events/BookingDialog.tsx](../../apps/web/src/events/BookingDialog.tsx) | Synchronous purchase guard, receipt, failure and retry | — |
| [apps/web/src/events/Discovery.tsx](../../apps/web/src/events/Discovery.tsx) | Loading, empty and error states, search and purchasing | — |
| [apps/web/src/events/Filters.tsx](../../apps/web/src/events/Filters.tsx) | Date, text and price filters, labels and keyboard behavior | — |
| [apps/web/src/events/catalog.ts](../../apps/web/src/events/catalog.ts) | Query key, stale/refetch policy and catalog presentation | — |
| [apps/web/src/lib/api.ts](../../apps/web/src/lib/api.ts) | Typed request/response parsing, money precision and expired sessions | Tab session exposed to same-origin script |
| [apps/web/src/main.tsx](../../apps/web/src/main.tsx) | Client root, router, providers and styles | — |
| [apps/web/src/styles.css](../../apps/web/src/styles.css) | Layout, contrast, breakpoints, focus and reduced motion | — |
| [apps/web/tests/auth.test.tsx](../../apps/web/tests/auth.test.tsx) | Fixture lifecycle and test assertions for auth | — |
| [apps/web/tests/catalog.test.tsx](../../apps/web/tests/catalog.test.tsx) | Fixture lifecycle and test assertions for catalog | — |
| [apps/web/tests/dialog-focus-trap.test.tsx](../../apps/web/tests/dialog-focus-trap.test.tsx) | Modal dialog Tab/Shift+Tab focus wrap assertions | — |
| [apps/web/tests/management.test.tsx](../../apps/web/tests/management.test.tsx) | Fixture lifecycle and test assertions for management | — |
| [apps/web/tests/precision.test.ts](../../apps/web/tests/precision.test.ts) | Fixture lifecycle and test assertions for precision | — |
| [apps/web/tests/setup.ts](../../apps/web/tests/setup.ts) | Fixture lifecycle and test assertions for setup | — |
| [apps/web/tests/start-time.test.tsx](../../apps/web/tests/start-time.test.tsx) | Fixture lifecycle and test assertions for start time | — |
| [apps/web/tsconfig.json](../../apps/web/tsconfig.json) | Type checks, output and module resolution | — |
| [apps/web/vite.config.ts](../../apps/web/vite.config.ts) | Client build, proxy and test service ports | — |
| [apps/web/vitest.config.ts](../../apps/web/vitest.config.ts) | UI environment, test discovery and coverage | — |
| [compose.yaml](../../compose.yaml) | Database initialization, dependency health, volume lifecycle and loopback ingress | Shared bootstrap DB role; mutable base tag |
| [docs/architecture-decisions.md](../../docs/architecture-decisions.md) | Decision records compared with transaction, history, token and UI behavior | Documented operational limits |
| [docs/catalog.md](../../docs/catalog.md) | Validation, pricing, availability, search and cutoff definitions | — |
| [docs/decisions.md](../../docs/decisions.md) | Development choices reconciled with implementation | — |
| [docs/interview-notes.md](../../docs/interview-notes.md) | Questions and explanations tied to actual decisions and code | Candidate interview unverified |
| [docs/openapi.yaml](../../docs/openapi.yaml) | Operations, required fields, success and failure contracts and real Swagger rendering | — |
| [docs/personal-review-checklist.md](../../docs/personal-review-checklist.md) | Candidate-owned review topics and attestation state | Candidate review outstanding |
| [docs/requirements-traceability.md](../../docs/requirements-traceability.md) | Employer crosswalk, detailed IDs and independent status tally | Manual obligations listed separately |
| [docs/screenshots/add-seats.png](../../docs/screenshots/add-seats.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/admin.png](../../docs/screenshots/admin.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/booking-confirmation.png](../../docs/screenshots/booking-confirmation.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/booking-dialog-390.png](../../docs/screenshots/booking-dialog-390.png) | Real browser capture; verified PNG header and 390 × 844 dimensions | — |
| [docs/screenshots/booking-dialog.png](../../docs/screenshots/booking-dialog.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/booking-success-390.png](../../docs/screenshots/booking-success-390.png) | Real browser capture; verified PNG header and 390 × 844 dimensions | — |
| [docs/screenshots/cancelled-booking.png](../../docs/screenshots/cancelled-booking.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/create-event.png](../../docs/screenshots/create-event.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/discover-1440.png](../../docs/screenshots/discover-1440.png) | Real browser capture; verified PNG header and 1425 × 1390 dimensions | — |
| [docs/screenshots/discover-390.png](../../docs/screenshots/discover-390.png) | Real browser capture; verified PNG header and 375 × 2284 dimensions | — |
| [docs/screenshots/discovery.png](../../docs/screenshots/discovery.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/history-390.png](../../docs/screenshots/history-390.png) | Real browser capture; verified PNG header and 390 × 844 dimensions | — |
| [docs/screenshots/login-1440.png](../../docs/screenshots/login-1440.png) | Real browser capture; verified PNG header and 1440 × 900 dimensions | — |
| [docs/screenshots/login.png](../../docs/screenshots/login.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/mobile-booking.png](../../docs/screenshots/mobile-booking.png) | Real browser capture; verified PNG header and 390 × 844 dimensions | — |
| [docs/screenshots/mobile-discovery.png](../../docs/screenshots/mobile-discovery.png) | Real browser capture; verified PNG header and 390 × 844 dimensions | — |
| [docs/screenshots/my-bookings.png](../../docs/screenshots/my-bookings.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/registration.png](../../docs/screenshots/registration.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/search.png](../../docs/screenshots/search.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [docs/screenshots/update-event.png](../../docs/screenshots/update-event.png) | Real browser capture; verified PNG header and 1440 × 1000 dimensions | — |
| [e2e/compose-smoke.mjs](../../e2e/compose-smoke.mjs) | Production assets, Swagger, identity/receipt persistence and restored stock | — |
| [e2e/database-target.test.mjs](../../e2e/database-target.test.mjs) | Disposable database guard assertions before PG connection | — |
| [e2e/package-lock.json](../../e2e/package-lock.json) | npm v3 lock; 19 entries, tarball integrity and clean install | — |
| [e2e/package.json](../../e2e/package.json) | Runtime/development dependencies, engines and executable scripts | — |
| [e2e/playwright.config.ts](../../e2e/playwright.config.ts) | Engine, worker, failure artifact, test service and retry settings | — |
| [e2e/run.mjs](../../e2e/run.mjs) | Schema allocation, migration, seed, isolated runner and cleanup | — |
| [e2e/tests/booking.spec.ts](../../e2e/tests/booking.spec.ts) | Nine real workflows including sellout, roles, keyboard, reload and duplicate writes | — |
| [e2e/tests/reflow.spec.ts](../../e2e/tests/reflow.spec.ts) | 320px narrow-viewport overflow and maximum-estimate dialog tests | — |
| [docs/ai-usage/README.md](../../docs/ai-usage/README.md) | Archive inventory for main, development and review sessions | Candidate human sign-off |
| [docs/ai-usage/assessment.txt](../../docs/ai-usage/assessment.txt) | Original instruction artifact compared with audit scope; attachment provenance | Input prompt |
| [docs/ai-usage/conversations/claude-code-01-foyer-product-refinement.jsonl](../../docs/ai-usage/conversations/claude-code-01-foyer-product-refinement.jsonl) | Redacted Claude Code session transcript; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-01-rollout-2026-12-11T13-52-54-01a26432-b34b-7840-9968-7bf58c1ad93b.jsonl](../../docs/ai-usage/conversations/codex-01-rollout-2026-12-11T13-52-54-01a26432-b34b-7840-9968-7bf58c1ad93b.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-02-rollout-2026-12-11T11-43-54-01a263bc-9974-7d92-9e81-298b0fafef21.jsonl](../../docs/ai-usage/conversations/codex-02-rollout-2026-12-11T11-43-54-01a263bc-9974-7d92-9e81-298b0fafef21.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-03-rollout-2026-12-11T13-53-12-01a26432-fb59-7f91-b6ab-0a2c2b9af14c.jsonl](../../docs/ai-usage/conversations/codex-03-rollout-2026-12-11T13-53-12-01a26432-fb59-7f91-b6ab-0a2c2b9af14c.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-04-rollout-2026-12-11T13-53-00-01a26432-ca92-73a2-9c83-35ec7c8313a5.jsonl](../../docs/ai-usage/conversations/codex-04-rollout-2026-12-11T13-53-00-01a26432-ca92-73a2-9c83-35ec7c8313a5.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-05-rollout-2026-12-11T11-45-03-01a263bd-a675-7671-b05b-cd0b43ac6f11.jsonl](../../docs/ai-usage/conversations/codex-05-rollout-2026-12-11T11-45-03-01a263bd-a675-7671-b05b-cd0b43ac6f11.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-06-rollout-2026-12-13T12-51-59-01a26e47-a910-7a73-9124-f0e01c600b8f.jsonl](../../docs/ai-usage/conversations/codex-06-rollout-2026-12-13T12-51-59-01a26e47-a910-7a73-9124-f0e01c600b8f.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-07-rollout-2026-12-13T12-17-01-01a26e27-a5aa-7493-973f-29e3d246af94.jsonl](../../docs/ai-usage/conversations/codex-07-rollout-2026-12-13T12-17-01-01a26e27-a5aa-7493-973f-29e3d246af94.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-08-rollout-2026-12-13T12-14-02-01a26e24-e97a-7481-9cf3-e18867720aa4.jsonl](../../docs/ai-usage/conversations/codex-08-rollout-2026-12-13T12-14-02-01a26e24-e97a-7481-9cf3-e18867720aa4.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-09-rollout-2026-12-13T12-51-43-01a26e47-6911-7f62-b7f6-1143d57783d6.jsonl](../../docs/ai-usage/conversations/codex-09-rollout-2026-12-13T12-51-43-01a26e47-6911-7f62-b7f6-1143d57783d6.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-10-rollout-2026-12-11T11-45-14-01a263bd-d2d8-71b2-8d49-3422f735fcce.jsonl](../../docs/ai-usage/conversations/codex-10-rollout-2026-12-11T11-45-14-01a263bd-d2d8-71b2-8d49-3422f735fcce.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-11-rollout-2026-12-13T12-23-10-01a26e2d-45b4-7750-b004-358679321988.jsonl](../../docs/ai-usage/conversations/codex-11-rollout-2026-12-13T12-23-10-01a26e2d-45b4-7750-b004-358679321988.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-12-rollout-2026-12-13T12-13-52-01a26e24-c057-79b3-85ba-e654ce4f8377.jsonl](../../docs/ai-usage/conversations/codex-12-rollout-2026-12-13T12-13-52-01a26e24-c057-79b3-85ba-e654ce4f8377.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-13-rollout-2026-12-13T12-23-02-01a26e2d-253f-7b40-b5a5-47b99e3c7228.jsonl](../../docs/ai-usage/conversations/codex-13-rollout-2026-12-13T12-23-02-01a26e2d-253f-7b40-b5a5-47b99e3c7228.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-14-rollout-2026-12-13T12-13-57-01a26e24-d5d6-79a0-8ed8-df66e6d604d0.jsonl](../../docs/ai-usage/conversations/codex-14-rollout-2026-12-13T12-13-57-01a26e24-d5d6-79a0-8ed8-df66e6d604d0.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-15-rollout-2026-12-13T12-51-30-01a26e47-35dd-7732-91cd-062d39aafd88.jsonl](../../docs/ai-usage/conversations/codex-15-rollout-2026-12-13T12-51-30-01a26e47-35dd-7732-91cd-062d39aafd88.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-16-rollout-2026-12-13T12-23-17-01a26e2d-6145-7782-bc60-8c3a43ee3e1a.jsonl](../../docs/ai-usage/conversations/codex-16-rollout-2026-12-13T12-23-17-01a26e2d-6145-7782-bc60-8c3a43ee3e1a.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-17-rollout-2026-12-13T12-36-10-01a26e39-2bd9-7eb3-a704-c0787f8de467.jsonl](../../docs/ai-usage/conversations/codex-17-rollout-2026-12-13T12-36-10-01a26e39-2bd9-7eb3-a704-c0787f8de467.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-18-rollout-2026-12-13T12-17-11-01a26e27-c964-7be3-91a5-4547d399e558.jsonl](../../docs/ai-usage/conversations/codex-18-rollout-2026-12-13T12-17-11-01a26e27-c964-7be3-91a5-4547d399e558.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-19-rollout-2026-12-11T11-44-47-01a263bd-6aa5-70a0-97ab-f3ffd9a79f8c.jsonl](../../docs/ai-usage/conversations/codex-19-rollout-2026-12-11T11-44-47-01a263bd-6aa5-70a0-97ab-f3ffd9a79f8c.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/conversations/codex-20-rollout-2026-12-11T13-56-51-01a26436-52ba-7460-8ed0-230066688961.jsonl](../../docs/ai-usage/conversations/codex-20-rollout-2026-12-11T13-56-51-01a26436-52ba-7460-8ed0-230066688961.jsonl) | Redacted Codex session rollout; JSONL parsed and email/secret scanned | Candidate authenticity check |
| [docs/ai-usage/final-audit-request.txt](../../docs/ai-usage/final-audit-request.txt) | Original instruction artifact compared with audit scope; attachment provenance | Input prompt |
| [docs/ai-usage/l5-audit-request.txt](../../docs/ai-usage/l5-audit-request.txt) | Original instruction artifact compared with audit scope; attachment provenance | Input prompt |
| [docs/ai-usage/product-review-request.txt](../../docs/ai-usage/product-review-request.txt) | Product refinement input prompt preserved in archive | Input prompt |
| [docs/ai-usage/redact-conversation-exports.py](../../docs/ai-usage/redact-conversation-exports.py) | Secret and third-party email redaction script for conversation exports | — |
| [reports/README.md](../../reports/README.md) | Index linking baseline and final-audit report generations | — |
| [reports/api-checks.txt](../../reports/api-checks.txt) | Historical API command and exit evidence | Retained historical snapshot |
| [reports/backend-audit.md](../../reports/backend-audit.md) | Per-endpoint checks and transaction review | Retained historical snapshot |
| [reports/backend-coverage.json](../../reports/backend-coverage.json) | Historical per-file coverage counters, JSON parsed | — |
| [reports/backend-tests.json](../../reports/backend-tests.json) | Historical Jest result inventory | Retained historical snapshot |
| [reports/concurrency.md](../../reports/concurrency.md) | Earlier contention and rollback trials | Retained historical snapshot |
| [reports/e2e-compose.md](../../reports/e2e-compose.md) | Historical production persistence experiment | Retained historical snapshot |
| [reports/e2e-playwright.json](../../reports/e2e-playwright.json) | Historical real-browser counts and outcomes | Retained historical snapshot |
| [reports/final-audit/BROWSER_AUDIT.md](../../reports/final-audit/BROWSER_AUDIT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/CONCURRENCY_TEST_REPORT.md](../../reports/final-audit/CONCURRENCY_TEST_REPORT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/DEFECT_AND_FIX_LEDGER.md](../../reports/final-audit/DEFECT_AND_FIX_LEDGER.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/FILE_REVIEW_LEDGER.md](../../reports/final-audit/FILE_REVIEW_LEDGER.md) | Self-inventory reconciled with complete branch path list | Scope and limits in report |
| [reports/final-audit/FINAL_ENGINEERING_AUDIT.md](../../reports/final-audit/FINAL_ENGINEERING_AUDIT.md) | Final findings, references and evidence checked against the named workstream | Manual submission gate |
| [reports/final-audit/HIDDEN_TEST_SIMULATION.md](../../reports/final-audit/HIDDEN_TEST_SIMULATION.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/MUTATION_TEST_REPORT.md](../../reports/final-audit/MUTATION_TEST_REPORT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/PERFORMANCE_REPORT.md](../../reports/final-audit/PERFORMANCE_REPORT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/REQUIREMENT_TRACEABILITY.md](../../reports/final-audit/REQUIREMENT_TRACEABILITY.md) | Final findings, references and evidence checked against the named workstream | Manual submission gate |
| [reports/final-audit/SECURITY_AUDIT.md](../../reports/final-audit/SECURITY_AUDIT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/SUBMISSION_CHECKLIST.md](../../reports/final-audit/SUBMISSION_CHECKLIST.md) | Final findings, references and evidence checked against the named workstream | Manual submission gate |
| [reports/final-audit/TEST_EXECUTION_REPORT.md](../../reports/final-audit/TEST_EXECUTION_REPORT.md) | Final findings, references and evidence checked against the named workstream | Scope and limits in report |
| [reports/final-audit/browser.audit.cjs](../../reports/final-audit/browser.audit.cjs) | Replay of observed mobile purchase/conflict, focus, offline and expired session behavior | — |
| [reports/final-audit/screenshots/confirmed-mobile-booking.png](../../reports/final-audit/screenshots/confirmed-mobile-booking.png) | Real browser capture; verified PNG chunks and 390 × 844 dimensions | — |
| [reports/final-audit/screenshots/network-error-and-retry.png](../../reports/final-audit/screenshots/network-error-and-retry.png) | Real browser capture; verified PNG chunks and 390 × 844 dimensions | — |
| [reports/final-audit/screenshots/real-cancellation-conflict.png](../../reports/final-audit/screenshots/real-cancellation-conflict.png) | Real browser capture; verified PNG chunks and 390 × 844 dimensions | — |
| [reports/final-audit/screenshots/real-inventory-conflict.png](../../reports/final-audit/screenshots/real-inventory-conflict.png) | Real browser capture; verified PNG chunks and 390 × 844 dimensions | — |
| [reports/final-engineering-audit.md](../../reports/final-engineering-audit.md) | Prior verdict, findings and associated code revisions | Retained historical snapshot |
| [reports/final-run.json](../../reports/final-run.json) | Prior clean revision, machine counts and coverage | Retained historical snapshot |
| [reports/final-verification.md](../../reports/final-verification.md) | Original clean-checkout reproduction and counts | Retained historical snapshot |
| [reports/frontend-audit.md](../../reports/frontend-audit.md) | Earlier browser findings and limitations | Retained historical snapshot |
| [reports/frontend-coverage.json](../../reports/frontend-coverage.json) | Historical per-file coverage counters, JSON parsed | — |
| [reports/frontend-tests.txt](../../reports/frontend-tests.txt) | Historical Vitest case output | Retained historical snapshot |
| [reports/infrastructure-audit.md](../../reports/infrastructure-audit.md) | Runtime failure recovery and CI assumptions | Retained historical snapshot |
| [reports/product-review/REVIEW.md](../../reports/product-review/REVIEW.md) | Product refinement checklist and review notes | Superseded by final handoff |
| [reports/review.md](../../reports/review.md) | Original specialist findings and decisions | Retained historical snapshot |
| [reports/security-audit.md](../../reports/security-audit.md) | Baseline controls, registry advisories and deployment assumptions | Retained historical snapshot |
| [reports/submission-readiness.md](../../reports/submission-readiness.md) | Candidate artifact delivery and deadline | Retained historical snapshot |
| [reports/summary.md](../../reports/summary.md) | Development baseline and limitations | Retained historical snapshot |
| [reports/test-quality-audit.md](../../reports/test-quality-audit.md) | Historical red/green replay and mutation outcomes | Retained historical snapshot |
| [reports/web-checks.txt](../../reports/web-checks.txt) | Historical web command output | Retained historical snapshot |
| [scripts/test-database.cjs](../../scripts/test-database.cjs) | Local disposable database URL guard for integration and E2E harnesses | — |
