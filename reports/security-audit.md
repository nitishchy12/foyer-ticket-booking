# Application security and dependency audit

**Scope.** On December 11, 2026 (IST), this review examined baseline `98e3880`, the locked npm graphs, the running local Compose ingress and a separate fresh clone with its own disposable PostgreSQL 16 database. No P0 or P1 security defect was established. The two deployment findings below affect hardening. The conclusions assume a local reviewer or trusted ingress and trusted host/DB operators. A public, multi-tenant deployment, OS image vulnerabilities, external secrets managers and disaster recovery were outside this verification.

## Dependency evidence

Node 24.18.0 and npm 11.16.0 queried the registry. From the repository root the four independent commands and exit statuses were:

| Command | Exit | Findings |
|---|---:|---|
| `npm audit --prefix apps/api --json` | 1 | 18 moderate package records, zero low/high/critical |
| `npm audit --prefix apps/api --omit=dev --json` | 0 | 0 |
| `npm audit --prefix apps/web --json` | 0 | 0 |
| `npm audit --prefix e2e --json` | 0 | 0 |

**SEC-01 · P2, test supply chain.** The expected deployment contains only production packages. The runtime stage copies a pruned tree and runs as UID 1000. Inspect `apps/api/Dockerfile:11` and run `docker compose exec -T api npm ls --omit=dev --all glob minimatch --json`. The installed runtime returned the package root with an empty dependency result (npm exit 1 for no matches). The 18 records are in the development graph rooted at `apps/api/package.json:48`. npm directly identified five unique advisories affecting two package names. Sixteen further package names inherit risk through dependency edges. npm's “moderate” is an advisory classification; the project-specific reachability here is restricted to test/CI tooling. [npm audit semantics](https://docs.npmjs.com/cli/v11/commands/npm-audit/)

### Underlying advisories

One installed path to the top-level glob is `jest → @jest/core → @jest/reporters → glob@13.0.7` (lockfile line 5811). The other enters through `jest → @jest/core → @jest/transform → babel-plugin-istanbul → test-exclude → glob@10.5.0` (8792). Affected minimatch copies are under glob (10.2.6, line 5843), test-exclude (10.2.6, 8854) and test-exclude's glob (9.0.9, 8831). These references and the inventory below refer to `apps/api/package-lock.json` at the reviewed revision.

| ID | Affected installed copies and affected upstream range | Behavior, application exposure and minimal upstream fix |
|---|---|---|
| A | glob 10.5.0. Upstream ranges ≥9 to <13.0.7 and 14.0.0–14.0.1 | A cancelled filesystem walk may keep consuming resources. This matters if a test runner relies on cancelling a walk to bound resource use. The committed Jest config supplies local paths. The split fixed releases are 13.0.7 and 14.0.2. [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) |
| B | glob 13.0.7. Upstream range 13.0.5–14.0.5 | Ignore-pattern expansion can use more memory/CPU than intended. The repository controls the test globs. An HTTP attendee cannot supply these ignore rules. Fixed in 14.0.6. [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) |
| C | glob 10.5.0 and 13.0.7. Upstream range ≤14.0.5 | An absolute ignore rule may omit an exclusion when the working path has braces. Affected tooling could include files the reviewer expects it to skip. Test discovery and coverage use explicit repository globs, and workflow artifacts use separate allowlisted paths. Fixed in 14.0.6. [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| D | minimatch 9.0.9 and both affected 10.2.6 copies. Upstream range ≥7 to <11.0.1 | Certain patterns under a nondefault optimization level can exhaust resources during matching. Jest and coverage process repository-owned patterns in CI. No application handler imports this matcher. Fixed in 11.0.1. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) |
| E | minimatch 9.0.9 and both affected 10.2.6 copies. Upstream range 7.4.0–11.0.7 | Escaping may change which paths match an intended literal. This could affect tooling file inclusion/exclusion. API catalog search uses Prisma filters and its own SQL LIKE metacharacter handling. Fixed in 11.0.8. [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |

### All 18 npm package records

One resolved path per package is shown, along with npm's immediate propagation edges. Here **J** expands to `jest@30.5.2`, **C** to `J → @jest/core`, and **T** to `C → @jest/transform → babel-plugin-istanbul → test-exclude`. Each entry is development-only. Descendants inherit the leaf behaviors, fixes and compatibility limitations above. The five advisories account for all upstream advisory objects in the JSON.

| Package and resolved version | Lock line | Dependency path | npm's immediate reason |
|---|---:|---|---|
| jest 30.5.2 | 6265 | J | @jest/core, jest-cli |
| @jest/core 30.5.2 | 1500 | C | @jest/reporters, @jest/transform, jest-config, jest-resolve-dependencies, jest-runner, jest-runtime, jest-snapshot |
| @jest/expect 30.5.2 | 1574 | C → jest-config → jest-circus → @jest/expect | jest-snapshot |
| @jest/globals 30.5.2 | 1629 | C → jest-runtime → @jest/globals | @jest/expect |
| @jest/reporters 30.5.2 | 1675 | C → @jest/reporters | @jest/transform, glob |
| @jest/transform 30.5.2 | 1795 | C → @jest/transform | babel-plugin-istanbul |
| babel-jest 30.5.2 | 3935 | C → jest-config → babel-jest | @jest/transform, babel-plugin-istanbul |
| babel-plugin-istanbul 8.0.0 | 3957 | C → @jest/transform → babel-plugin-istanbul | test-exclude |
| glob 13.0.7 and 10.5.0 | 5811, 8792 | C → @jest/reporters → glob and T → glob | A–C and minimatch |
| jest-circus 30.5.2 | 6307 | C → jest-config → jest-circus | @jest/expect, jest-runtime, jest-snapshot |
| jest-cli 30.5.2 | 6339 | J → jest-cli | @jest/core, jest-config |
| jest-config 30.5.2 | 6372 | C → jest-config | babel-jest, glob, jest-circus, jest-runner |
| jest-resolve-dependencies 30.5.2 | 6609 | C → jest-resolve-dependencies | jest-snapshot |
| jest-runner 30.5.2 | 6623 | C → jest-runner | @jest/transform, jest-runtime |
| jest-runtime 30.5.2 | 6657 | C → jest-runtime | @jest/globals, @jest/transform, glob, jest-snapshot |
| jest-snapshot 30.5.2 | 6692 | C → jest-snapshot | @jest/transform |
| minimatch 10.2.6, 9.0.9 | 5843, 8831, 8854 | C → @jest/reporters → glob → minimatch, T → glob → minimatch, and T → minimatch | D, E |
| test-exclude 7.0.2 | 8777 | T | glob, minimatch |

**Remediation tested.** The registry's latest Jest release was 30.5.2. npm suggested Jest 30.4.2 for several root records. In a private temporary directory holding only copies of the API manifest and lock, `npm install --package-lock-only --ignore-scripts --no-audit --save-dev --save-exact jest@30.4.2` followed by `npm audit --json` still reported 18 moderate records; the proposed next change returned to 30.5.2. This was a lock-resolution experiment. No downgrade went into the application. Forcing glob 14 or minimatch 11 exceeds consumer ranges (e.g. test-exclude 7.0.2 declares glob ^10.4.1 and minimatch ^10.2.2). An override could change discovery and coverage. Reassess when parent packages support patched majors, then rerun the full suite and compare discovered cases. Confidence is high for this lockfile and scan date; future registries and dependency graphs can differ.

## Application observations and limits

| Boundary | Expected behavior | Independently verified evidence |
|---|---|---|
| Credentials, claims and roles | Only a valid session can access protected operations. Public registration creates USER. Stored passwords remain private. | `apps/api/src/auth.ts:16` sets Argon2id to 19 MiB, two iterations and one lane. Lines 23, 54, 74 and 102 restrict returned user fields, reject extra registration keys, use a dummy verification for unknown users, and pin algorithm, issuer, audience and expiry. Line 119 reloads the role. The strength of the 32-character minimum signing secret still depends on the operator following the random-key setup. [OWASP password-storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |
| Mutation and history access | Administrators manage the catalog. Owners can access and cancel their purchases. | `apps/api/src/app.ts:49`, `shared.ts:14` and `events.ts:167` gate protected routes and mutations. `bookings.ts:89` checks the owner under the event lock; `bookings.ts:126` scopes history to the verified subject. `seed.ts:8` leaves existing identities unchanged and rejects an ordinary account for admin provisioning. |
| Validation and injection boundaries | Clients cannot control SQL structure, ownership, historical totals or role fields. | `apps/api/src/shared.ts:21` binds the UUID in tagged SQL. `events.ts:26`, `events.ts:127` and `bookings.ts:117` use strict schemas and parameterized filters. The search implementation escapes wildcard characters to enforce literal substring semantics. Configuration schema selection is allowlisted at `config.ts:19`. |
| Browser/session isolation | Browser-managed ambient credentials must not authorize a mutation without the user's bearer token. User text should render as text. | The HTTP client in `apps/web/src/lib/api.ts:59` stores a per-tab token and attaches an Authorization header at line 74. The server accepts bearer auth and permits a single configured CORS origin at `apps/api/src/app.ts:41`. Reviewed React source contained no raw HTML sink. The live SPA sent a self-only script CSP. A same-origin script compromise could read sessionStorage. Local logout clears the browser copy; a retained signed token expires within an hour. Public deployment requires HTTPS. |
| Rate limits, logging, errors | Avoid disclosing credentials or internals, limit authentication attempts and correlate failures. | `apps/api/src/app.ts:23` allowlists safe Pino fields; line 56 maps errors to public responses. `auth.ts:37` applies a 50-attempt, 15-minute limit per client to the auth router. `apps/web/nginx.conf:16` replaces incoming forwarded addresses and `compose.yaml:42` publishes only the loopback web port. Multiple API instances would have separate limit counters. Nginx's normal access format can record request paths and query strings, so bearer tokens belong only in headers. |
| Git and log exposure | Known local secrets and common credential formats should be absent. | A memory-only comparison against five actual local secret values and private-key, provider-token and JWT markers returned **0 matches** over all 193 distinct file blobs and 63 commit objects reachable at baseline. `git check-ignore .env .env.test .env.e2e` confirmed all three local files are ignored. The last 100 lines per Compose service yielded 260 log lines with 0 matches against the same corpus. A separate API/web sample included 100 structured records with no sensitive top-level field names. This bounded scan cannot detect every encoding, unknown credential format or future export. |

**Behavioral check.** A clean clone ran `npm ci`, `npm run build`, `npm run migrate`, then `npm test -- auth.test.cjs cancellation.test.cjs seed.test.cjs http.test.cjs history.test.cjs` from `apps/api` against its own generated-key PostgreSQL 16 `event_test` database. All five suites passed (26 tests, zero failed, skipped or retried). They assert JWT rejection, role and ownership checks, public errors and provisioning, among other behaviors. Test entry points include `apps/api/tests/auth.test.cjs:72`, `http.test.cjs:39` and `seed.test.cjs:9`.

**SEC-02 · P2 deployment hardening, high confidence.** A hosted request-serving role should carry just the SQL privileges it uses. The local Compose stack creates one bootstrap role at `compose.yaml:5` and uses the same account for migrations and serving at line 20. Read-only verification with `docker compose exec -T db psql -U organiser -d tickets -tAc 'SELECT rolsuper,rolcreaterole,rolcreatedb FROM pg_roles WHERE rolname=current_user'` returned `t|t|t`. A stolen service credential would therefore have cluster-wide capabilities. For external hosting, separate provisioning/migrations from runtime DML and verify startup, seed and upgrade against the restricted role. No database compromise was observed. Current evidence concerns the supplied local Compose stack.

**SEC-03 · P3 hardening, high confidence.** API docs expose an interactive client, for which the SPA's anti-framing and referrer policy are also desirable. Compare `curl -sI http://localhost:8080/docs/` and `curl -sI http://localhost:8080/`. Both returned 200. Only the SPA returned the configured framing, CSP and referrer headers; the docs route returned nosniff. Swagger is mounted before app-wide Helmet at `apps/api/src/server.ts:19`, and its Nginx location has its own `add_header` at `apps/web/nginx.conf:24`. Preserve explicit frame denial and referrer policy there, and test a Swagger-compatible CSP in Chromium before publishing. The review established the header difference, not a successful access-control bypass.
