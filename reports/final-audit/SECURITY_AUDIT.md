# Defensive review

The release review covered application-owned request handling, browser state, SQL access, secrets management and the shipped deployment configuration. The API loads the user and role server-side, checks booking ownership after locking, signs expiring tokens with a fixed algorithm, issuer and audience, and rejects fields outside each write schema. Parameterized queries and explicit returned fields limit data access. The API logs request IDs and route templates. The browser sends its tab-scoped bearer token in an Authorization header. Standard authentication, cross-account, admin, malformed-input, request-size, CORS and limiter evidence appears in the original security review and the integrated test results. No high or critical security defect was confirmed within the reviewed application scope. [Original security tests and authority matrix](../security-audit.md) · [Release tests](TEST_EXECUTION_REPORT.md) · [OWASP API risk categories](https://owasp.org/API-Security/editions/2023/en/0x11-t10/)

| December 13 lockfile audit | Exit | Reported advisories by severity |
|---|---:|---|
| API runtime, omit dev | 0 | 0 |
| API full | 1 | 18 moderate package records, five underlying glob/minimatch advisories in Jest/coverage tooling. Zero high or critical. |
| Web full | 0 | 0 |
| Browser runner full | 0 | 0 |

The registry query used `npm audit --package-lock-only --json --prefix <package>` and `--omit=dev` for the API runtime. All three version-3 lockfiles parsed. Every HTTPS-resolved tarball in the 699 API, 298 web and 19 browser-runner package entries had a SHA-512 integrity entry, and fresh lockfile installs succeeded. The earlier isolated Jest downgrade experiment still reported 18. No dependency changes were made. The advisory paths, affected versions and original references are in the [dependency investigation](../security-audit.md). [npm audit command scope](https://docs.npmjs.com/cli/v11/commands/npm-audit/)

| Remaining exposure | Effect and scope |
|---|---|
| Local Compose bootstrap role serves HTTP queries | A compromised application credential would have excessive PostgreSQL privileges. The supplied reviewer deployment publishes only a loopback web port. Split runtime and migration roles before external hosting. |
| Swagger and Nginx policy | Swagger's headers are weaker than the SPA's. Nginx uses a root master with unprivileged workers. The API runs as UID 1000. |
| Auth and resource limits | The limiter is per process. A copied token remains usable until expiry or rotation. A tab's session storage is accessible to same-origin script. History is unpaginated. Public multi-replica and large-account exposure were outside the verified configuration. |
| Vulnerability scanner reach | The npm result concerns published npm advisories at query time. OS image CVEs, external infrastructure, third-party service behavior and a public penetration assessment remain unverified. |
| Secret handling | Private configuration files are ignored. A local scan of reachable Git objects compared five generated local values and private-key, provider-token and signed-token markers without logging the values. The final handoff records the scan counts. Future native chat exports require a separate privacy check. |

The cancellation content-type fix verifies that invalid request bodies leave the confirmed receipt and inventory unchanged. The independent follow-up also accepted valid empty chunked requests. PostgreSQL now rejects invalid stored NaN prices regardless of the caller. [Defect evidence](DEFECT_AND_FIX_LEDGER.md)
