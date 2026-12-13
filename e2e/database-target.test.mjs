import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";

const runner = new URL("./", import.meta.url);
// Intercept the driver before it opens a socket, even if validation regresses.
const probe = `
  import pg from 'pg';
  pg.Client.prototype.connect = async () => { throw Error('driver reached'); };
  await import('./run.mjs');
`;
for (const [label, url, accepted] of [
  ["local dedicated database", "postgresql://127.0.0.1/event_e2e", true],
  ["different database", "postgresql://localhost/tickets", false],
  ["remote database", "postgresql://staging.invalid/event_e2e", false],
]) {
  test(label, () => {
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", probe],
      {
        cwd: runner,
        encoding: "utf8",
        env: { ...process.env, E2E_DATABASE_URL: url },
      },
    );
    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      accepted ? /Error: driver reached/ : /dedicated.*event_e2e/i,
    );
    if (!accepted) assert.doesNotMatch(result.stderr, /Error: driver reached/);
  });
}
