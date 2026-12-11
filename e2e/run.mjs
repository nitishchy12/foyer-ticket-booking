import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";

const dir = fileURLToPath(new URL(".", import.meta.url));
const api = fileURLToPath(new URL("../apps/api/", import.meta.url));
const envFile = fileURLToPath(new URL("../.env.e2e", import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const url = new URL(process.env.E2E_DATABASE_URL || process.env.DATABASE_URL);
if (
  !["postgres:", "postgresql:"].includes(url.protocol) ||
  url.pathname !== "/event_e2e"
) {
  throw new Error(
    "Provide a dedicated PostgreSQL database named event_e2e via E2E_DATABASE_URL or .env.e2e.",
  );
}

// Each Playwright invocation owns a separate schema, including its migration history.
const schema = "browser_" + randomBytes(8).toString("hex");
url.searchParams.delete("schema");
const database = new pg.Client({ connectionString: url.href });
url.searchParams.set("schema", schema);
url.searchParams.set("options", "-csearch_path=" + schema);
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  JWT_SECRET: randomBytes(48).toString("hex"),
  ADMIN_EMAIL: "organiser-" + schema + "@example.test",
  ADMIN_NAME: "Box Office",
  ADMIN_PASSWORD: randomBytes(24).toString("base64url"),
  PORT: "4101",
  WEB_ORIGIN: "http://127.0.0.1:4175",
  API_PROXY_TARGET: "http://127.0.0.1:4101",
};
function run(command, args, cwd) {
  const result = spawnSync(command, args, { env, cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  return result.status ?? 1;
}
await database.connect();
let created = false;
try {
  await database.query(`CREATE SCHEMA "${schema}"`);
  created = true;
  const migrated = run("npm", ["run", "migrate"], api);
  const seeded = migrated || run("npm", ["run", "seed"], api);
  process.exitCode =
    seeded ||
    run(
      process.execPath,
      [
        "node_modules/@playwright/test/cli.js",
        "test",
        ...process.argv.slice(2),
      ],
      dir,
    );
} finally {
  try {
    if (created) await database.query(`DROP SCHEMA "${schema}" CASCADE`);
  } finally {
    await database.end();
  }
}
