import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi } from "vitest";
import { Dialog } from "../src/components/Shared";

test("tabbing past the last control in a modal wraps focus back to the close button instead of escaping the dialog", async () => {
  const user = userEvent.setup();
  render(
    <Dialog title="Sample dialog" onClose={vi.fn()}>
      <button>First</button>
      <button>Last</button>
    </Dialog>,
  );
  const close = screen.getByRole("button", { name: "Close dialog" });
  const last = screen.getByRole("button", { name: "Last" });
  last.focus();
  expect(document.activeElement).toBe(last);
  await user.tab();
  expect(document.activeElement).toBe(close);
});

test("shift-tabbing back from the close button wraps focus to the last control", async () => {
  const user = userEvent.setup();
  render(
    <Dialog title="Sample dialog" onClose={vi.fn()}>
      <button>First</button>
      <button>Last</button>
    </Dialog>,
  );
  const close = screen.getByRole("button", { name: "Close dialog" });
  const last = screen.getByRole("button", { name: "Last" });
  close.focus();
  expect(document.activeElement).toBe(close);
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(last);
});
