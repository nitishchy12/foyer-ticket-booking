# Conversation archive inventory

**Status — original inputs present, complete conversation records outstanding.** The Incubyte kata, pages 3–4, requires the history of every AI session, including unsuccessful approaches. `assessment.txt` is the original development request. `final-audit-request.txt` is the original audit request. The [final engineering brief](l5-audit-request.txt) is the third original input. The [product refinement request](product-review-request.txt) is also preserved. These inputs contain the requests only.

Collect the original user-visible sessions from the Codex client/account in which the work ran. For each row, keep the tool's native format and contents. The suggested names below assume JSONL; use the original extension for Markdown, JSON or text. Store files directly under `prompts/`. If the client provides one combined original export with the full contents of several sessions, record the covered rows here and keep it once. If it produces separate exports, include each separately. A list of agent summaries cannot substitute for their conversations.

| Session to locate | Suggested filename | Work to find in it | Received |
|---|---|---|---|
| Main Foyer thread, including resumptions and final audit | codex-main.jsonl | Original brief through final handoff, including corrections | No |
| catalog | codex-catalog.jsonl | Event API, data model, concurrency review | No |
| web | codex-web.jsonl | Frontend construction and component tests | No |
| verification | codex-verification.jsonl | Docker, OpenAPI and browser journeys | No |
| audit_db | codex-audit-db.jsonl | Independent PostgreSQL contention experiments | No |
| audit_quality | codex-audit-quality.jsonl | Historical TDD replay and mutation checks | No |
| audit_security | codex-audit-security.jsonl | Security and dependency inspection | No |
| audit_web | codex-audit-web.jsonl | First browser audit workstream, including its interrupted work | No |
| compliance_final | codex-compliance-final.jsonl | Reconciliation with the employer PDF | No |
| browser_final | codex-browser-final.jsonl | Resumed independent browser and UX review | No |
| hiring_final | codex-hiring-final.jsonl | Engineering trade-offs and candidate interview preparation | No |
| runtime_final | codex-runtime-final.jsonl | Independent Docker, startup recovery and CI review | No |
| backend_final | codex-backend-final.jsonl | Independent final endpoint and transaction review | No |
| database | codex-database | SQL constraints, transaction interruption, load and query plans | No |
| client | codex-client | Three browser engines, repeat forms, accessibility and failure screenshots | No |
| server | codex-server | API contract simulation, request representations and mutation tests | No |
| independent | codex-independent | Final release review and independent empty-chunk regression | No |
| visual | codex-product-visual | UI hierarchy, style and responsive reflow | No |
| interactions | codex-product-interactions | Purchase reconciliation and discovery navigation | No |
| journeys | codex-product-journeys | Before/after screenshots, responsive checks and actual browser journeys | No |

The available agent interface and installed Codex commands offer no native user-visible export action for these completed threads. `codex archive` moves a thread into the client's archive. It does not produce a submission transcript. Internal runtime records can contain non-user-visible material. Candidate access to the original conversations is needed.

1. Export each complete original conversation through the client where available. The employer alternatively accepts accessible public share links, or a complete verbatim copy named for the tool when the tool cannot export or store the history. Do not publish a private conversation link as part of this audit.
2. Inspect the beginning, end, nested conversations and failed attempts against the originals. Redact only credentials, personal information and local file paths as permitted. Preserve the originals and avoid format conversions.
3. Include any other session you used independently. Record each filename or verified link against its session. Check the staged file list with `git diff --cached --name-only -- prompts`. Confirm complete user-visible content and privacy before committing.
4. After committing, verify `git ls-tree -r --name-only HEAD prompts` and compare SHA-256 hashes with the candidate-approved export files. Follow the [submission procedure](../reports/submission-readiness.md) for bundle restoration and comparison.

No personal review or reflection has been signed on the candidate's behalf.
