import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const project = "foyer-smoke-" + randomBytes(6).toString("hex");
const env = {
  ...process.env,
  POSTGRES_PASSWORD: randomBytes(32).toString("hex"),
  JWT_SECRET: randomBytes(48).toString("hex"),
  ADMIN_EMAIL: "box-office@example.test",
  ADMIN_PASSWORD: randomBytes(24).toString("hex"),
  WEB_PORT: "0",
  WEB_ORIGIN: "http://localhost:8080",
};
const args = [
  "compose",
  "-p",
  project,
  "--env-file",
  "/dev/null",
  "-f",
  "compose.yaml",
];
function compose(parameters, capture = false) {
  return execFileSync("docker", [...args, ...parameters], {
    cwd,
    env,
    encoding: "utf8",
    stdio: capture ? "pipe" : "inherit",
  });
}
const origin = () => "http://" + compose(["port", "web", "8080"], true).trim();
async function api(base, route, status, { data, token } = {}) {
  const response = await fetch(base + "/api" + route, {
    method: data === undefined ? "GET" : "POST",
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      ...(data !== undefined && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(data),
  });
  assert.equal(response.status, status, route);
  return response.json();
}

try {
  compose(["up", "--build", "--detach", "--wait", "--wait-timeout", "180"]);
  const base = origin();
  const html = await (await fetch(base + "/events")).text();
  assert.match(html, /<div id="root"><\/div>/);
  const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  assert.ok(script);
  assert.match(
    (await fetch(base + script)).headers.get("content-type"),
    /javascript/,
  );
  assert.match(
    await (await fetch(base + "/openapi.yaml")).text(),
    /openapi: 3/,
  );
  assert.equal((await fetch(base + "/docs/")).status, 200);
  assert.deepEqual(await (await fetch(base + "/ready")).json(), {
    status: "ready",
  });
  compose([
    "exec",
    "-T",
    "-e",
    "ADMIN_EMAIL",
    "-e",
    "ADMIN_PASSWORD",
    "api",
    "npm",
    "run",
    "seed",
  ]);
  const privileged = await api(base, "/auth/login", 200, {
    data: { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
  });
  assert.equal(privileged.user.role, "ADMIN");
  compose(["exec", "-T", "api", "npm", "run", "seed", "--", "--demo"]);
  const user = {
    email: "restart-check@example.test",
    password: randomBytes(20).toString("hex"),
  };
  const before = await api(base, "/auth/register", 201, {
    data: { ...user, name: "Persistence Check" },
  });
  const listings = await api(base, "/events/search?category=Concert", 200, {
    token: before.token,
  });
  const show = listings.items.find((item) => item.seatsAvailable >= 2);
  assert.ok(show);
  const booked = await api(base, "/events/" + show.id + "/book", 201, {
    data: { tickets: 2 },
    token: before.token,
  });
  compose(["down"]);
  compose(["up", "--detach", "--wait", "--wait-timeout", "180"]);
  const restarted = origin();
  const after = await api(restarted, "/auth/login", 200, { data: user });
  assert.equal(after.user.id, before.user.id);
  const [saved] = await api(restarted, "/bookings/me", 200, {
    token: after.token,
  });
  assert.equal(saved.id, booked.id);
  assert.equal(saved.status, "CONFIRMED");
  const cancelled = await api(
    restarted,
    "/bookings/" + booked.id + "/cancel",
    200,
    { token: after.token, data: {} },
  );
  assert.equal(cancelled.status, "CANCELLED");
  const fresh = await api(restarted, "/events/search?category=Concert", 200, {
    token: after.token,
  });
  assert.equal(
    fresh.items.find((item) => item.id === show.id)?.seatsAvailable,
    show.seatsAvailable,
  );
  if (process.argv.includes("--browser")) {
    const { chromium, expect } = await import("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.goto(restarted + "/docs/");
      await expect(
        page.getByRole("heading", { name: /Foyer Ticket API/ }),
      ).toBeVisible();
      await expect(
        page.locator('.opblock-summary-path[data-path="/api/events/search"]'),
      ).toBeVisible();
      await page.goto(restarted + "/bookings");
      await page.getByLabel("Email", { exact: true }).fill(user.email);
      await page.getByLabel("Password", { exact: true }).fill(user.password);
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(
        page.getByRole("heading", { name: "My bookings" }),
      ).toBeVisible();
      await expect(page.getByText(booked.id, { exact: true })).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Cancel booking" }),
      ).toBeDisabled();
    } finally {
      await browser.close();
    }
    console.log(
      "Chromium rendered the interactive Swagger operation list and the production SPA receipt after sign-in.",
    );
  }
  console.log(
    "Production assets, OpenAPI, Swagger, readiness, private admin provisioning, demo data, registration and booking verified. User and booking IDs persisted across compose down/up; cancellation restored the original inventory.",
  );
} finally {
  // This random project owns its named volume. Keep other projects and volumes untouched.
  compose(["down", "--volumes", "--remove-orphans", "--rmi", "local"]);
}
