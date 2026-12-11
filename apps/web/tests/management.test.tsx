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

test("editing just the venue sends only the changed field and leaves concurrent catalog edits intact", async () => {
  const fetch = vi
    .fn()
    .mockImplementation(async (_url: string, init: RequestInit) =>
      init.method === "PUT"
        ? Response.json(event)
        : Response.json({ items: [event], total: 1, page: 1, pageSize: 9 }),
    );
  const user = visit("/admin", fetch, true);
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  const dialog = within(screen.getByRole("dialog"));
  await user.clear(dialog.getByLabelText("Venue"));
  await user.type(dialog.getByLabelText("Venue"), "Hall B");
  await user.click(dialog.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Event updated.")).toBeVisible();
  expect(
    JSON.parse(
      fetch.mock.calls.find(([, init]) => init.method === "PUT")![1].body,
    ),
  ).toEqual({ venue: "Hall B" });
});

test("an administrator can correct a rejected inventory increase and must confirm deletion", async () => {
  let blocked = true,
    deleted = false;
  const fetch = vi
    .fn()
    .mockImplementation(async (url: string, init: RequestInit) => {
      if (url.endsWith("/add-seats"))
        return blocked
          ? Response.json(
              { error: { message: "Maximum capacity reached" } },
              { status: 409 },
            )
          : Response.json(event);
      if (init.method === "DELETE") {
        deleted = true;
        return new Response(null, { status: 204 });
      }
      return Response.json({
        items: deleted ? [] : [event],
        total: deleted ? 0 : 1,
        page: 1,
        pageSize: 9,
      });
    });
  const user = visit("/admin", fetch, true);
  await user.click(await screen.findByRole("button", { name: "Add seats" }));
  let dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByRole("button", { name: "Add seats" })).toBeDisabled();
  await user.type(dialog.getByLabelText("Seats to add"), "4");
  await user.click(dialog.getByRole("button", { name: "Add seats" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent(
    "Maximum capacity reached",
  );
  blocked = false;
  await user.clear(dialog.getByLabelText("Seats to add"));
  await user.type(dialog.getByLabelText("Seats to add"), "2");
  await user.click(dialog.getByRole("button", { name: "Add seats" }));
  expect(await screen.findByText("Seats added.")).toBeVisible();
  expect(
    JSON.parse(
      fetch.mock.calls.filter(([url]) => url.endsWith("/add-seats"))[1][1].body,
    ),
  ).toEqual({ seats: 2 });
  await user.click(screen.getByRole("button", { name: "Delete" }));
  dialog = within(screen.getByRole("dialog"));
  await user.click(dialog.getByRole("button", { name: "Cancel" }));
  expect(deleted).toBe(false);
  await user.click(screen.getByRole("button", { name: "Delete" }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Delete event",
    }),
  );
  expect(
    await screen.findByRole("heading", { name: "No upcoming events" }),
  ).toBeVisible();
  expect(deleted).toBe(true);
});
