import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { test, expect, vi } from "vitest";
import App from "../src/App";
import { readSession } from "../src/lib/api";
function visit(path: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
test("registration explains missing name, invalid email and short password before calling the API", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  visit("/register");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "missing-domain");
  await user.type(screen.getByLabelText("Password"), "elevenchars");
  await user.click(screen.getByRole("button", { name: "Create account" }));
  expect(await screen.findByText("Enter your name.")).toBeVisible();
  expect(screen.getByText("Enter a valid email address.")).toBeVisible();
  expect(screen.getByText(/at least 12 characters/i)).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
});
test("login reports the server error and lets the user try again", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ error: { message: "Invalid email or password." } }),
          { status: 401 },
        ),
      ),
  );
  visit("/login");
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByText("Enter a valid email address.")).toBeVisible();
  await user.type(screen.getByLabelText("Email"), "user@example.test");
  await user.type(screen.getByLabelText("Password"), "test-password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Invalid email or password.",
  );
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
});

test("after sign-in, the requested page is restored and logout clears the session", async () => {
  const fetch = vi.fn().mockImplementation(async (path: string) =>
    path.endsWith("/login")
      ? Response.json({
          token: "abc",
          user: {
            id: "u",
            name: "Eva",
            email: "eva@example.test",
            role: "USER",
          },
        })
      : Response.json([]),
  );
  vi.stubGlobal("fetch", fetch);
  visit("/bookings");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "eva@example.test");
  await user.type(screen.getByLabelText("Password"), "example-login");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  expect(
    await screen.findByRole("heading", { name: "No bookings yet" }),
  ).toBeVisible();
  expect(
    fetch.mock.calls.some(
      ([path, init]) =>
        path === "/api/bookings/me" &&
        init.headers.Authorization === "Bearer abc",
    ),
  ).toBe(true);
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(
    await screen.findByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(sessionStorage.getItem("foyer.session")).toBeNull();
});

test.each(["login", "register"])(
  "one pending %s submission sends one request and a failed attempt can be retried",
  async (path) => {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fetch = vi.fn(async () => {
      await pending;
      return Response.json(
        { error: { message: "Try again." } },
        { status: 503 },
      );
    });
    vi.stubGlobal("fetch", fetch);
    visit("/" + path);
    const user = userEvent.setup();
    if (path === "register") {
      await user.type(screen.getByLabelText("Name", { exact: true }), "Alice");
    }
    await user.type(screen.getByLabelText("Email"), "alice@example.test");
    await user.type(screen.getByLabelText("Password"), "sample-password");
    const submit = screen.getByRole("button", {
      name: path === "register" ? "Create account" : "Sign in",
    });
    const form = submit.closest("form")!;
    await act(async () => {
      form.requestSubmit();
      form.requestSubmit();
    });
    expect(submit).toBeDisabled();
    expect(fetch).toHaveBeenCalledTimes(1);
    release();
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    await user.click(submit);
    expect(fetch).toHaveBeenCalledTimes(2);
  },
);

test("a sign-in response arriving after registration cannot replace the new account", async () => {
  let release!: (reply: Response) => void;
  const pendingSignIn = new Promise<Response>((resolve) => {
    release = resolve;
  });
  const account = (id: string) => ({
    token: id + "-token",
    user: { id, name: id, email: id + "@example.test", role: "USER" },
  });
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith("/login")) return pendingSignIn;
    if (url.endsWith("/register")) return Response.json(account("new"));
    return Response.json({ items: [], total: 0, page: 1, pageSize: 9 });
  });
  vi.stubGlobal("fetch", fetch);
  visit("/login");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "old@example.test");
  await user.type(screen.getByLabelText("Password"), "sample-password");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  await user.click(screen.getByRole("link", { name: "Create an account" }));
  await user.type(
    screen.getByLabelText("Name", { exact: true }),
    "New attendee",
  );
  await user.type(screen.getByLabelText("Email"), "new@example.test");
  await user.type(screen.getByLabelText("Password"), "sample-password");
  await user.click(screen.getByRole("button", { name: "Create account" }));
  expect(
    await screen.findByRole("heading", { name: "Discover events" }),
  ).toBeVisible();
  await act(async () => release(Response.json(account("old"))));
  expect(readSession()?.user.id).toBe("new");
});
