import { act, render, screen, within } from "@testing-library/react";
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
        ? data({ id: "booking-42", totalPrice: "24.60", event }, 201)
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

test("an expired session clears cached authentication and returns to sign-in", async () => {
  visit(
    vi
      .fn()
      .mockImplementation(async () =>
        data({ error: { message: "Sign in to continue." } }, 401),
      ),
  );
  expect(
    await screen.findByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent(/session expired/i);
  expect(sessionStorage.length).toBe(0);
});

test("range errors prevent an invalid query and clearing filters resets the search", async () => {
  const fetch = vi.fn().mockImplementation(async () => data(page([event]))),
    user = visit(fetch);
  await user.click(screen.getByRole("button", { name: "Filters" }));
  await user.type(screen.getByLabelText("Start date"), "2099-01-30");
  await user.type(screen.getByLabelText("End date"), "2099-01-01");
  await user.click(screen.getByRole("button", { name: "Apply filters" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "End date must be on or after start date.",
  );
  await user.clear(screen.getByLabelText("Start date"));
  await user.clear(screen.getByLabelText("End date"));
  await user.type(screen.getByLabelText("Min price"), "20");
  await user.type(screen.getByLabelText("Max price"), "10");
  await user.click(screen.getByRole("button", { name: "Apply filters" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Max price must be at least min price.",
  );
  expect(fetch.mock.calls.some(([url]) => url.includes("/search?"))).toBe(
    false,
  );
  await user.click(screen.getByRole("button", { name: "Clear all filters" }));
  expect(screen.getByLabelText("Min price")).toHaveValue(null);
});

test("pagination fetches the requested page and exposes first and last boundaries", async () => {
  const fetch = vi.fn().mockImplementation(async (url: string) => {
    const n = Number(
      new URL("https://fixture.test" + url).searchParams.get("page"),
    );
    return data({
      items: [{ ...event, name: n === 1 ? "First event" : "Last event" }],
      page: n,
      pageSize: 9,
      total: 10,
    });
  });
  const user = visit(fetch);
  expect(await screen.findByText("First event")).toBeVisible();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(await screen.findByText("Last event")).toBeVisible();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Previous" }));
  expect(await screen.findByText("First event")).toBeVisible();
});

test("rapid confirmation before the next render submits a single purchase", async () => {
  const fetch = vi
    .fn()
    .mockImplementation(async (url: string) =>
      url.endsWith("/book")
        ? data({ id: "one-booking", totalPrice: "12.30", event }, 201)
        : data(page([event])),
    );
  const user = visit(fetch);
  await user.click(await screen.findByRole("button", { name: "Book tickets" }));
  const form = within(screen.getByRole("dialog"))
    .getByRole("button", { name: "Confirm booking" })
    .closest("form")!;
  act(() => {
    form.requestSubmit();
    form.requestSubmit();
  });
  expect(await screen.findByText("Booking confirmed")).toBeVisible();
  expect(
    fetch.mock.calls.filter(([url]) => url.endsWith("/book")),
  ).toHaveLength(1);
});

test("confirmation uses the purchased event name after a catalog rename", async () => {
  let currentName = event.name;
  const fetch = vi.fn().mockImplementation(async (url: string) => {
    if (url.endsWith("/book")) {
      currentName = "Renamed after purchase";
      return data({ id: "purchased", totalPrice: "12.30", event }, 201);
    }
    return data(page([{ ...event, name: currentName }]));
  });
  const user = visit(fetch);
  await user.click(await screen.findByRole("button", { name: "Book tickets" }));
  await user.click(screen.getByRole("button", { name: "Confirm booking" }));
  expect(await screen.findByText("Booking confirmed")).toBeVisible();
  expect(
    within(screen.getByRole("article")).getByRole("heading"),
  ).toHaveTextContent("Renamed after purchase");
  expect(
    within(screen.getByRole("dialog")).getByRole("heading", { level: 3 }),
  ).toHaveTextContent(event.name);
});

test.each(["gateway", "interrupted body"])(
  "an uncertain %s response offers history recovery without a repeat purchase",
  async (failure) => {
    const fetch = vi.fn(async (url: string) => {
      if (!url.endsWith("/book")) return data(page([event]));
      return failure === "gateway"
        ? new Response(null, { status: 504 })
        : new Response("{", { status: 201 });
    });
    const user = visit(fetch);
    await user.click(
      await screen.findByRole("button", { name: "Book tickets" }),
    );
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Confirm booking" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent(
      /check your bookings/i,
    );
    expect(
      dialog.queryByRole("button", { name: "Confirm booking" }),
    ).toBeNull();
    expect(
      dialog.getByRole("link", { name: "Check my bookings" }),
    ).toHaveAttribute("href", "/bookings");
    expect(
      fetch.mock.calls.filter(([url]) => url.endsWith("/book")),
    ).toHaveLength(1);
  },
);

test("a discovery URL restores both the filter and the results page", async () => {
  const fetch = vi.fn(async (url: string) => {
    const query = new URL(url, "https://fixture.test").searchParams;
    const requestedPage = Number(query.get("page"));
    return data({
      items: [{ ...event, name: "Result on page " + requestedPage }],
      total: 12,
      pageSize: 9,
      page: requestedPage,
    });
  });
  visit(fetch, "/events?name=Waves&page=2");
  expect(await screen.findByText("Result on page 2")).toBeVisible();
  expect(screen.getByLabelText("Event name")).toHaveValue("Waves");
  expect(screen.getByText("Page 2 of 2")).toBeVisible();
  expect(fetch.mock.calls[0][0]).toContain("name=Waves");
});
