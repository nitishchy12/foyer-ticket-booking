import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { test, expect, vi } from "vitest";
import App from "../src/App";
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
