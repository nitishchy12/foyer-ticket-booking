import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { test, expect, vi } from "vitest";
import App from "../src/App";
import { saveSession } from "../src/lib/api";
const event = {
  id: "event-1",
  eventCode: "WAVE",
  name: "Night Waves",
  venue: "Town Hall",
  category: "Concert",
  startsAt: "2099-08-20T10:00:00Z",
  ticketPrice: "12.30",
  seatsAvailable: 4,
};
function data(value: unknown, status = 200) {
  return Response.json(value, { status });
}
const page = (items: unknown[]) => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 9,
});
function visit(
  fetch: ReturnType<typeof vi.fn>,
  path = "/events",
  role: "USER" | "ADMIN" = "USER",
) {
  vi.stubGlobal("fetch", fetch);
  saveSession({
    token: "test-session",
    user: { id: "u", email: "fixture@example.test", name: "Fixture", role },
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
test("catalog disables sold-out and started cards while displaying event metadata", async () => {
  visit(
    vi.fn().mockResolvedValue(
      data(
        page([
          { ...event, seatsAvailable: 0 },
          {
            ...event,
            id: "past",
            name: "Matinee",
            startsAt: "2000-01-01T12:00:00Z",
          },
        ]),
      ),
    ),
  );
  const cards = await screen.findAllByRole("article");
  expect(within(cards[0]).getByText("Town Hall")).toBeVisible();
  expect(within(cards[0]).getByRole("button")).toBeDisabled();
  expect(within(cards[1]).getByRole("button")).toBeDisabled();
});
test("applied search uses the backend and explains empty results", async () => {
  const fetch = vi.fn().mockImplementation(async () => data(page([])));
  const user = visit(fetch);
  await user.type(screen.getByLabelText("Event name"), "silent");
  await user.click(screen.getByRole("button", { name: "Apply filters" }));
  expect(
    fetch.mock.calls.some(
      ([path]) =>
        String(path).includes("/events/search?") &&
        String(path).includes("name=silent"),
    ),
  ).toBe(true);
  expect(await screen.findByText("No matching events")).toBeVisible();
});
test("loading resolves into a recoverable API error", async () => {
  let resolve!: (value: Response) => void;
  visit(
    vi.fn().mockImplementation(
      () =>
        new Promise<Response>((r) => {
          resolve = r;
        }),
    ),
  );
  expect(screen.getByRole("status")).toHaveTextContent("Loading events");
  resolve(data({ error: { message: "Service unavailable" } }, 503));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Service unavailable",
  );
  expect(screen.getByRole("button", { name: "Retry" })).toBeVisible();
});
test("booking validates quantity, estimates cost and displays the server reference", async () => {
  const fetch = vi
    .fn()
    .mockImplementation(async (url: string) =>
      url.endsWith("/book")
        ? data({ id: "booking-42", totalPrice: "24.60" }, 201)
        : data(page([event])),
    );
  const user = visit(fetch);
  await user.click(await screen.findByRole("button", { name: "Book tickets" }));
  const dialog = within(screen.getByRole("dialog")),
    input = dialog.getByLabelText("Ticket quantity");
  await user.clear(input);
  await user.type(input, "5");
  expect(
    dialog.getByRole("button", { name: "Confirm booking" }),
  ).toBeDisabled();
  await user.clear(input);
  await user.type(input, "2");
  expect(dialog.getByText("₹24.6")).toBeVisible();
  await user.click(dialog.getByRole("button", { name: "Confirm booking" }));
  expect(await screen.findByText("Booking confirmed")).toBeVisible();
  expect(screen.getByText("booking-42")).toBeVisible();
  expect(
    JSON.parse(
      fetch.mock.calls.find(([url]) => url.endsWith("/book"))![1].body,
    ),
  ).toEqual({ tickets: 2 });
});
test("a rejected booking keeps the dialog open and refreshes inventory", async () => {
  let seats = 4;
  const fetch = vi.fn().mockImplementation(async (url: string) => {
    if (url.endsWith("/book")) {
      seats = 0;
      return data({ error: { message: "Insufficient seats" } }, 409);
    }
    return data(page([{ ...event, seatsAvailable: seats }]));
  });
  const user = visit(fetch);
  await user.click(await screen.findByRole("button", { name: "Book tickets" }));
  await user.click(screen.getByRole("button", { name: "Confirm booking" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Insufficient seats",
  );
  expect(screen.queryByText("Booking confirmed")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Confirm booking" }),
  ).toBeDisabled();
});
test("ordinary users who visit the admin URL see the catalog and no management navigation", async () => {
  visit(
    vi.fn().mockImplementation(async () => data(page([event]))),
    "/admin",
  );
  expect(await screen.findByText("Night Waves")).toBeVisible();
  expect(
    screen.queryByRole("link", { name: "Manage events" }),
  ).not.toBeInTheDocument();
});
