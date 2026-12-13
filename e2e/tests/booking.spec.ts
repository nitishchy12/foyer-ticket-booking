import { randomBytes } from "node:crypto";
import path from "node:path";
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const admin = {
  email: process.env.ADMIN_EMAIL!,
  password: process.env.ADMIN_PASSWORD!,
};
const patron = {
  name: "Guest Reviewer",
  email: "guest@example.test",
  password: randomBytes(24).toString("base64url"),
};
const adminEventName = "After Hours at the Gallery";
const shows = [
  {
    name: "Paper Lantern Sessions",
    venue: "Lakeside Amphitheatre",
    category: "Concert",
    price: "425.50",
    seats: 36,
  },
  {
    name: "The Design Assembly",
    venue: "Forum Hall",
    category: "Conference",
    price: "650.00",
    seats: 18,
  },
  {
    name: "The Glass Menagerie",
    venue: "Little Stage",
    category: "Theatre",
    price: "300.00",
    seats: 12,
  },
  {
    name: "Sunday Table Tennis",
    venue: "Civic Sports Club",
    category: "Sports",
    price: "150.00",
    seats: 1,
  },
];
let organiserToken: string;
const ids = new Map<string, string>();
const headers = (token: string) => ({ Authorization: "Bearer " + token });

async function signIn(page: Page, user: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/events$/);
}

async function capture(page: Page, file: string) {
  if (process.env.CAPTURE_SCREENS !== "1") return;
  await page.screenshot({
    path: path.resolve(__dirname, "../../docs/screenshots", file + ".png"),
    animations: "disabled",
  });
}

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((n) => n.target),
    })),
  ).toEqual([]);
}

async function eventInCatalog(request: APIRequestContext, name: string) {
  const response = await request.get("/api/events/search", {
    params: { name },
    headers: headers(organiserToken),
  });
  expect(response.status()).toBe(200);
  return (await response.json()).items;
}

async function ownSession(request: APIRequestContext, email: string) {
  const user = {
    name: "Test Attendee",
    email,
    password: randomBytes(24).toString("base64url"),
  };
  const response = await request.post("/api/auth/register", { data: user });
  expect(response.status()).toBe(201);
  return { user, token: (await response.json()).token };
}

test.beforeAll(async ({ request }) => {
  const session = await request.post("/api/auth/login", { data: admin });
  expect(session.status()).toBe(200);
  organiserToken = (await session.json()).token;
  for (const [index, show] of shows.entries()) {
    const existing = await eventInCatalog(request, show.name);
    if (existing.length) {
      ids.set(show.name, existing[0].id);
      continue;
    }
    const starts = new Date();
    starts.setUTCDate(starts.getUTCDate() + 10 + index * 2);
    starts.setUTCHours(13, 30, 0, 0);
    const response = await request.post("/api/events", {
      headers: headers(organiserToken),
      data: {
        name: show.name,
        venue: show.venue,
        category: show.category,
        eventCode: "PROGRAMME-" + (index + 1),
        startsAt: starts.toISOString(),
        seatsAvailable: show.seats,
        ticketPrice: show.price,
      },
    });
    expect(response.status()).toBe(201);
    ids.set(show.name, (await response.json()).id);
  }
});

test("guest registers, signs in, filters the live catalog, buys two tickets and cancels", async ({
  page,
  request,
}) => {
  const show = shows[0];
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await capture(page, "login");
  await audit(page);
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(
    page.getByRole("heading", { name: "Create an account" }),
  ).toBeVisible();
  await capture(page, "registration");
  await page.getByLabel("Name", { exact: true }).fill(patron.name);
  await page.getByLabel("Email", { exact: true }).fill(patron.email);
  await page.getByLabel("Password", { exact: true }).fill(patron.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/events$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await signIn(page, patron);
  await expect(
    page.getByRole("heading", { name: shows[3].name }),
  ).toBeVisible();
  await capture(page, "discovery");
  await page.reload();
  await expect(page.getByRole("heading", { name: show.name })).toBeVisible();
  await page.getByLabel("Event name", { exact: true }).fill("lantern");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("Venue", { exact: true }).fill("Lakeside");
  await page.getByLabel("Category", { exact: true }).selectOption("Concert");
  const searched = page.waitForResponse(
    (r) =>
      r.url().includes("/api/events/search?") &&
      new URL(r.url()).searchParams.get("venue") === "Lakeside",
  );
  await page.getByRole("button", { name: "Apply filters" }).click();
  expect((await searched).status()).toBe(200);
  await expect(page.getByRole("article")).toHaveCount(1);
  await capture(page, "search");
  await page.getByRole("button", { name: "Book tickets" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Ticket quantity").fill("2");
  await expect(modal).toContainText("851");
  await capture(page, "booking-dialog");
  const booked = page.waitForResponse(
    (r) => r.url().endsWith("/book") && r.request().method() === "POST",
  );
  await modal.getByRole("button", { name: "Confirm booking" }).click();
  const result = await booked;
  expect(result.status()).toBe(201);
  const booking = await result.json();
  expect(booking).toMatchObject({
    totalPrice: "851.00",
    ticketCount: 2,
    status: "CONFIRMED",
  });
  await expect(
    page.getByRole("heading", { name: "Booking confirmed" }),
  ).toBeVisible();
  await capture(page, "booking-confirmation");
  expect((await eventInCatalog(request, show.name))[0].seatsAvailable).toBe(
    show.seats - 2,
  );
  await page.getByText("View my bookings", { exact: true }).click();
  await expect(page.getByText(show.name, { exact: true })).toBeVisible();
  await expect(page.getByText(/confirmed/i).first()).toBeVisible();
  await capture(page, "my-bookings");
  await page
    .getByRole("button", { name: "Cancel booking", exact: true })
    .click();
  const cancellation = page.waitForResponse(
    (r) =>
      r.url().endsWith("/bookings/" + booking.id + "/cancel") &&
      r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Confirm cancellation" }).click();
  const cancelled = await cancellation;
  expect(cancelled.status()).toBe(200);
  expect(await cancelled.json()).toMatchObject({
    id: booking.id,
    status: "CANCELLED",
  });
  await expect(
    page.getByRole("term").filter({ hasText: /^Cancelled at$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cancel booking" }),
  ).toBeDisabled();
  await capture(page, "cancelled-booking");
  await page.reload();
  await expect(
    page.getByRole("term").filter({ hasText: /^Cancelled at$/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cancel booking" }),
  ).toBeDisabled();
  expect((await eventInCatalog(request, show.name))[0].seatsAvailable).toBe(
    show.seats,
  );
});

test("administrator creates, edits, increases capacity and archives an event", async ({
  page,
  request,
}) => {
  await signIn(page, admin);
  await page.getByRole("link", { name: "Manage events" }).click();
  await expect(page.getByText(shows[0].name, { exact: true })).toBeVisible();
  await audit(page);
  await capture(page, "admin");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel("Event code").fill("GALLERY-LATE");
  await form.getByLabel("Event name").fill(adminEventName);
  await form.getByLabel("Venue").fill("South Gallery");
  await form.getByLabel("Category").selectOption("Other");
  const start = new Date(Date.now() + 21 * 86400_000);
  await form.getByLabel("Starts at").fill(start.toISOString().slice(0, 16));
  await form.getByLabel("Ticket price").fill("120.50");
  await form.getByLabel("Available seats").fill("10");
  await capture(page, "create-event");
  await form.getByRole("button", { name: "Create event", exact: true }).click();
  const managementItem = page
    .getByRole("article")
    .filter({ hasText: adminEventName });
  await expect(managementItem).toBeVisible();
  await managementItem
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await form.getByLabel("Venue").fill("West Gallery");
  await capture(page, "update-event");
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(managementItem).toContainText("West Gallery");
  await managementItem
    .getByRole("button", { name: "Add seats", exact: true })
    .click();
  await form.getByLabel("Seats to add").fill("7");
  await capture(page, "add-seats");
  await form.getByRole("button", { name: "Add seats", exact: true }).click();
  await expect
    .poll(
      async () =>
        (await eventInCatalog(request, adminEventName))[0].seatsAvailable,
    )
    .toBe(17);
  await page.getByRole("link", { name: "Discover" }).click();
  await expect(
    page.getByRole("heading", { name: adminEventName }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Manage events" }).click();
  await managementItem
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await form.getByRole("button", { name: "Delete event" }).click();
  await expect(managementItem).toHaveCount(0);
  expect(await eventInCatalog(request, adminEventName)).toEqual([]);
});

test("ordinary attendees cannot reach event administration from the browser or API", async ({
  page,
  request,
}) => {
  const { user, token } = await ownSession(request, "observer@example.test");
  await signIn(page, user);
  await expect(page.getByRole("link", { name: "Manage events" })).toHaveCount(
    0,
  );
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/events$/);
  const response = await request.post(
    "/api/events/" + ids.get(shows[1].name) + "/add-seats",
    {
      data: { seats: 3 },
      headers: headers(token),
    },
  );
  expect(response.status()).toBe(403);
  expect((await eventInCatalog(request, shows[1].name))[0].seatsAvailable).toBe(
    shows[1].seats,
  );
});

test("last ticket can be purchased once and the sold-out event stays listed", async ({
  page,
  request,
}) => {
  const show = shows[3];
  const { user, token } = await ownSession(request, "player@example.test");
  await signIn(page, user);
  const card = page.getByRole("article").filter({ hasText: show.name });
  await card.getByRole("button", { name: "Book tickets" }).click();
  await page.getByRole("button", { name: "Confirm booking" }).click();
  await expect(
    page.getByRole("heading", { name: "Booking confirmed" }),
  ).toBeVisible();
  await page.goto("/events");
  await expect(card.getByRole("button")).toBeDisabled();
  await expect(card).toContainText(/sold out/i);
  const extra = await request.post(
    "/api/events/" + ids.get(show.name) + "/book",
    { headers: headers(token), data: { tickets: 1 } },
  );
  expect(extra.status()).toBe(409);
  expect((await extra.json()).error.code).toBe("INSUFFICIENT_SEATS");
  expect((await eventInCatalog(request, show.name))[0].seatsAvailable).toBe(0);
});

test("mobile navigation, filters and booking work by keyboard without critical accessibility violations", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { user } = await ownSession(request, "mobile@example.test");
  await signIn(page, user);
  await expect(
    page.getByRole("heading", { name: shows[0].name }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "My bookings" })).toBeVisible();
  await capture(page, "mobile-discovery");
  await audit(page);
  const filterButton = page.getByRole("button", {
    name: "Filters",
    exact: true,
  });
  await filterButton.focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Category", { exact: true }).selectOption("Concert");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  const buy = page.getByRole("button", { name: "Book tickets" });
  await buy.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(
    await dialog.evaluate((el) => el.contains(document.activeElement)),
  ).toBe(true);
  await capture(page, "mobile-booking");
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(buy).toBeFocused();
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "My bookings" }).click();
  await expect(page).toHaveURL(/\/bookings$/);
});

test("rapid confirmation of one order persists a single two-ticket purchase", async ({
  page,
  request,
}) => {
  const show = shows[0];
  const [before] = await eventInCatalog(request, show.name);
  const { user, token } = await ownSession(
    request,
    "repeat-submit@example.test",
  );
  await signIn(page, user);
  const card = page.getByRole("article").filter({ hasText: show.name });
  await card.getByRole("button", { name: "Book tickets" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ticket quantity").fill("2");
  // Dispatch both submissions before the browser can paint the pending state.
  await dialog.locator("form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(
    dialog.getByRole("heading", { name: "Booking confirmed" }),
  ).toBeVisible();
  const history = await request.get("/api/bookings/me", {
    headers: headers(token),
  });
  expect(history.status()).toBe(200);
  const bookings = await history.json();
  expect(bookings).toHaveLength(1);
  expect(bookings[0]).toMatchObject({
    eventId: before.id,
    ticketCount: 2,
    status: "CONFIRMED",
  });
  const [after] = await eventInCatalog(request, show.name);
  expect(after.seatsAvailable).toBe(before.seatsAvailable - 2);
});

test("rapid submission of one seat addition increases capacity once", async ({
  page,
  request,
}) => {
  const show = shows[0];
  const [before] = await eventInCatalog(request, show.name);
  await signIn(page, admin);
  await page.getByRole("link", { name: "Manage events" }).click();
  const card = page.getByRole("article").filter({ hasText: show.name });
  await card.getByRole("button", { name: "Add seats" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Seats to add").fill("3");
  await dialog.locator("form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(page.getByRole("status")).toHaveText("Seats added.");
  const [after] = await eventInCatalog(request, show.name);
  expect(after.totalSeats).toBe(before.totalSeats + 3);
  expect(after.seatsAvailable).toBe(before.seatsAvailable + 3);
});

test("a lost purchase acknowledgement survives reload and leads to the committed receipt", async ({
  page,
  request,
}) => {
  const show = shows[0];
  const { user, token } = await ownSession(
    request,
    "lost-receipt@example.test",
  );
  const [before] = await eventInCatalog(request, show.name);
  await signIn(page, user);
  const card = page.getByRole("article").filter({ hasText: show.name });
  const dialog = page.getByRole("dialog");
  // Let the real server finish and commit before dropping its reply to the tab.
  let writes = 0;
  let reference = "";
  await page.route("**/api/events/*/book", async (route) => {
    writes++;
    const reply = await route.fetch();
    expect(reply.status()).toBe(201);
    reference = (await reply.json()).id;
    await route.abort("connectionreset");
  });
  await card.getByRole("button", { name: "Book tickets" }).click();
  await dialog.getByRole("button", { name: "Confirm booking" }).click();
  await expect(dialog.getByRole("alert")).toContainText(/check your bookings/i);
  await expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toHaveCount(0);
  await page.reload();
  await card.getByRole("button", { name: "Book tickets" }).click();
  await expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toHaveCount(0);
  let historyUnavailable = true;
  await page.route("**/api/bookings/me", (route) =>
    historyUnavailable
      ? route.fulfill({
          status: 503,
          json: { error: { message: "History unavailable" } },
        })
      : route.continue(),
  );
  await dialog.getByRole("link", { name: "Check my bookings" }).click();
  await expect(page.getByRole("alert")).toHaveText("History unavailable");
  await page.goBack();
  await card.getByRole("button", { name: "Book tickets" }).click();
  await expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toHaveCount(0);
  historyUnavailable = false;
  await dialog.getByRole("link", { name: "Check my bookings" }).click();
  await expect(page.getByText(reference, { exact: true })).toBeVisible();
  expect(writes).toBe(1);
  const history = await request.get("/api/bookings/me", {
    headers: headers(token),
  });
  expect((await history.json()).map((b: { id: string }) => b.id)).toEqual([
    reference,
  ]);
  expect((await eventInCatalog(request, show.name))[0].seatsAvailable).toBe(
    before.seatsAvailable - 1,
  );
  await page.goBack();
  await card.getByRole("button", { name: "Book tickets" }).click();
  await expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toBeEnabled();
});

test("browser Back and reload restore the applied discovery search and editable filters", async ({
  page,
  request,
}) => {
  const { user } = await ownSession(request, "catalog-history@example.test");
  await signIn(page, user);
  await page.getByLabel("Event name").fill("Lantern");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("Venue").fill("Lakeside");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("link", { name: "My bookings" }).click();
  await expect(
    page.getByRole("heading", { name: "My bookings", exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Event name")).toHaveValue("Lantern");
  await expect(page.getByLabel("Venue")).toHaveValue("Lakeside");
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: shows[0].name }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(page.getByRole("article")).toHaveCount(shows.length);
});
