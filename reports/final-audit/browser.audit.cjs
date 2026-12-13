const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const path = require("node:path");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const assert = require("node:assert/strict");
const fromE2E = createRequire(
  path.resolve(__dirname, "../../e2e/package.json"),
);
const { chromium, expect } = fromE2E("@playwright/test");
const { AxeBuilder } = fromE2E("@axe-core/playwright");

async function audit() {
  const origin = process.env.AUDIT_BASE_URL;
  if (!origin || new URL(origin).hostname !== "127.0.0.1") {
    throw new Error(
      "Set AUDIT_BASE_URL to the disposable loopback web origin.",
    );
  }
  const screenDir = mkdtempSync(path.join(tmpdir(), "foyer-browser-screens-"));
  console.log("Screenshot directory", screenDir);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      baseURL: origin,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      timezoneId: "Asia/Kolkata",
    });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const failed = [];
    const errors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("requestfailed", (r) => failed.push(new URL(r.url()).pathname));
    page.on("response", (r) => {
      if (r.status() >= 400)
        errors.push([new URL(r.url()).pathname, r.status()]);
    });
    const shot = (file) =>
      page.screenshot({
        path: path.join(screenDir, file + ".png"),
        animations: "disabled",
      });
    async function scan(state) {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      console.log(
        state,
        JSON.stringify({
          violations: result.violations.map((v) => v.id),
          incomplete: result.incomplete.map((v) => v.id),
          contrastPassed: result.passes.some((v) => v.id === "color-contrast"),
        }),
      );
      assert.deepEqual(
        result.violations.map((v) => v.id),
        [],
      );
    }
    async function call(route, method, status, data, token) {
      const r = await page.request.fetch("/api" + route, {
        method,
        data,
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      assert.equal(r.status(), status, method + " " + route);
      return r.json();
    }

    const tag = randomUUID().slice(0, 8);
    const person = {
      name: "Box Office Guest",
      email: "guest-" + tag + "@example.test",
      password: randomUUID(),
    };
    const user = await call("/auth/register", "POST", 201, person);
    const other = await call("/auth/register", "POST", 201, {
      ...person,
      email: "other-" + tag + "@example.test",
    });
    const admin = await call("/auth/login", "POST", 200, {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    const event = await call(
      "/events",
      "POST",
      201,
      {
        name: "Lantern Theatre " + tag,
        venue: "Foundry Hall",
        eventCode: "SHOW-" + tag,
        category: "Theatre",
        startsAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
        ticketPrice: "64.25",
        seatsAvailable: 3,
      },
      admin.token,
    );

    await page.goto("/bookings");
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email", { exact: true }).fill(person.email);
    await page.getByLabel("Password", { exact: true }).fill(person.password);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: "No bookings yet" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Discover events" }).click();
    const card = page.getByRole("article").filter({ hasText: event.name });
    await expect(card).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("heading", { name: "No bookings yet" }),
    ).toBeVisible();
    await page.goForward();
    await expect(card).toBeVisible();
    await page.reload();
    await expect(card).toBeVisible();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        "horizontal overflow at " + width,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const buy = card.getByRole("button", { name: "Book tickets" });
    await buy.focus();
    assert.equal(
      await buy.evaluate((e) => getComputedStyle(e).outlineStyle),
      "solid",
    );
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("button", { name: "Close dialog" }),
    ).toBeFocused();
    // The browser chrome can receive keyboard focus at a wrap boundary.
    // No page control outside the modal may receive focus.
    for (const key of ["Tab", "Tab", "Tab", "Tab", "Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      assert.equal(
        await dialog.evaluate(
          (e) =>
            document.activeElement === document.body ||
            e.contains(document.activeElement),
        ),
        true,
      );
    }
    await page.keyboard.press("Escape");
    await expect(buy).toBeFocused();
    assert.deepEqual(
      { pageErrors, consoleErrors, failed, errors },
      { pageErrors: [], consoleErrors: [], failed: [], errors: [] },
    );

    await buy.click();
    await dialog.getByLabel("Ticket quantity").fill("2");
    await call(
      "/events/" + event.id + "/book",
      "POST",
      201,
      { tickets: 2 },
      other.token,
    );
    await dialog.getByRole("button", { name: "Confirm booking" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "There are not enough seats available.",
    );
    await expect(
      dialog.getByRole("heading", { name: "Booking confirmed" }),
    ).toHaveCount(0);
    await expect(
      dialog.getByRole("button", { name: "Confirm booking" }),
    ).toBeDisabled();
    assert.deepEqual(
      await call("/bookings/me", "GET", 200, undefined, user.token),
      [],
    );
    await scan("Rejected booking at 390px");
    await shot("real-inventory-conflict");
    await dialog.getByLabel("Ticket quantity").fill("1");
    await dialog.getByRole("button", { name: "Confirm booking" }).click();
    await expect(
      dialog.getByRole("heading", { name: "Booking confirmed" }),
    ).toBeVisible();
    await shot("confirmed-mobile-booking");
    await dialog.getByRole("link", { name: "View my bookings" }).click();
    await page.getByRole("button", { name: "Cancel booking" }).click();
    const [booking] = await call(
      "/bookings/me",
      "GET",
      200,
      undefined,
      user.token,
    );
    await call(
      "/bookings/" + booking.id + "/cancel",
      "POST",
      200,
      {},
      user.token,
    );
    await dialog.getByRole("button", { name: "Confirm cancellation" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "This booking has already been cancelled.",
    );
    await expect(
      dialog.getByRole("button", { name: "Confirm cancellation" }),
    ).toBeDisabled();
    await expect(
      page.getByText(
        "Booking cancelled. Your tickets have been returned to the event.",
      ),
    ).toHaveCount(0);
    await scan("Rejected cancellation at 390px");
    await shot("real-cancellation-conflict");
    await page.keyboard.press("Escape");
    await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
    const [history] = await call(
      "/bookings/me",
      "GET",
      200,
      undefined,
      user.token,
    );
    assert.equal(history.status, "CANCELLED");
    const listings = await call(
      "/events/search?name=" + encodeURIComponent(event.name),
      "GET",
      200,
      undefined,
      user.token,
    );
    assert.equal(
      listings.items.find((item) => item.id === event.id).seatsAvailable,
      1,
    );

    const catalog = "**/api/events?*";
    const gate = Promise.withResolvers();
    await page.route(catalog, async (r) => {
      await gate.promise;
      await r.abort("internetdisconnected");
    });
    await page.goto("/events");
    await expect(page.getByRole("status")).toHaveText("Loading events");
    gate.resolve();
    await expect(page.getByRole("alert")).toContainText("Could not connect");
    await shot("network-error-and-retry");
    await scan("Offline catalog at 390px");
    await page.unroute(catalog);
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(card).toBeVisible();
    await page.route(catalog, (r) =>
      r.fulfill({
        status: 401,
        json: { error: { message: "Sign in to continue." } },
      }),
    );
    await page.reload();
    await expect(page.getByRole("status")).toContainText(
      "Your session expired",
    );
    await expect(page).toHaveURL(/\/login$/);
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem("foyer.session")),
      null,
    );
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(
      errors.map(([, status]) => status),
      [409, 409, 401],
    );
    assert.deepEqual(failed, ["/api/events", "/api/events"]);
    console.log("Browser", browser.version(), {
      pageErrors: pageErrors.length,
      consoleErrors: consoleErrors.length,
      httpErrors: errors.map(([, status]) => status),
      abortedRequests: failed.length,
    });
  } finally {
    await browser.close();
  }
}
audit().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
