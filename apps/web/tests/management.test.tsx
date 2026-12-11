import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { test, expect, vi } from "vitest";
import App from "../src/App";
import { saveSession } from "../src/lib/api";
const event = {
  id: "e",
  name: "Lantern Live",
  venue: "Hall A",
  eventCode: "LANTERN",
  category: "Theatre",
  startsAt: "2099-01-03T11:00:00Z",
  ticketPrice: "23.50",
  seatsAvailable: 5,
};
const booking = {
  id: "b1",
  ticketCount: 2,
  totalPrice: "47.00",
  unitPrice: "23.50",
  bookedAt: "2025-01-02T00:00:00Z",
  status: "CONFIRMED",
  cancelledAt: null,
  eventStartsAt: event.startsAt,
  event,
};
function visit(path: string, fetch: ReturnType<typeof vi.fn>, admin = false) {
  vi.stubGlobal("fetch", fetch);
  saveSession({
    token: "session",
    user: {
      id: "u1",
      name: "Test",
      email: "user@example.test",
      role: admin ? "ADMIN" : "USER",
    },
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
test("cancellation requires confirmation and the refreshed history disables cancelled reservations", async () => {
  let status = "CONFIRMED";
  const fetch = vi.fn().mockImplementation(async (path: string) => {
    if (path.endsWith("/cancel")) status = "CANCELLED";
    return Response.json(
      path.endsWith("/cancel")
        ? { ...booking, status }
        : [{ ...booking, status }],
    );
  });
  const user = visit("/bookings", fetch);
  await user.click(
    await screen.findByRole("button", { name: "Cancel booking" }),
  );
  expect(fetch.mock.calls.some(([path]) => path.endsWith("/cancel"))).toBe(
    false,
  );
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Confirm cancellation",
    }),
  );
  expect(
    await screen.findByText("Cancelled", { selector: ".status-pill" }),
  ).toBeVisible();
  expect(screen.getByRole("button", { name: "Cancel booking" })).toBeDisabled();
});
test("history uses the current start boundary to disable cancellation", async () => {
  visit(
    "/bookings",
    vi
      .fn()
      .mockImplementation(async () =>
        Response.json([{ ...booking, eventStartsAt: "2000-01-01T00:00:00Z" }]),
      ),
  );
  expect(
    await screen.findByRole("button", { name: "Cancel booking" }),
  ).toBeDisabled();
});
test("administrator creation validates the code and other required fields before sending requests", async () => {
  const fetch = vi
      .fn()
      .mockImplementation(async () =>
        Response.json({ items: [event], total: 1, pageSize: 9, page: 1 }),
      ),
    user = visit("/admin", fetch, true);
  await user.click(await screen.findByRole("button", { name: "Create event" }));
  const dialog = within(screen.getByRole("dialog"));
  await user.click(dialog.getByRole("button", { name: "Create event" }));
  expect(dialog.getByLabelText("Event code")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(dialog.getByLabelText("Event name")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(fetch.mock.calls.some(([, init]) => init.method === "POST")).toBe(
    false,
  );
});
