import { expect, test, type Locator } from "@playwright/test";

// Isolate browser layout with values at the published catalog limits.
const event = {
  id: "77b2bb04-e035-4305-be51-c3c281bcc647",
  eventCode: "E".repeat(40),
  name: "N".repeat(160),
  venue: "V".repeat(160),
  category: "Conference",
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: "9999999999.99",
  seatsAvailable: 1_000_000_000,
};

test.use({ viewport: { width: 320, height: 740 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "foyer.session",
      JSON.stringify({
        token: "layout-fixture",
        user: {
          id: "layout-fixture",
          name: "Layout tester",
          email: "layout@example.test",
          role: "ADMIN",
        },
      }),
    );
  });
  await page.route("**/api/events?*", (route) =>
    route.fulfill({ json: { items: [event], total: 1, page: 1, pageSize: 9 } }),
  );
});

async function horizontalOverflow(element: Locator) {
  return element.evaluate((el) => el.scrollWidth - el.clientWidth);
}

test("administrators can read full-length event fields at a narrow viewport", async ({
  page,
}) => {
  await page.goto("/admin");
  const item = page.getByRole("article").filter({ hasText: event.name });
  await expect(item.getByText(event.seatsAvailable.toString())).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await horizontalOverflow(page.locator("html"))).toBeLessThanOrEqual(1);
});

test("the maximum booking estimate fits inside the narrow dialog", async ({
  page,
}) => {
  await page.goto("/events");
  await page.getByRole("button", { name: "Book tickets" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Ticket quantity").fill(String(event.seatsAvailable));
  await expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toBeEnabled();
  await page.evaluate(() => document.fonts.ready);
  expect(await horizontalOverflow(dialog)).toBeLessThanOrEqual(1);
});
