import { renderHook, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { useStarted } from "../src/components/Shared";
test("open booking controls expire at the exact start instant without waiting for another API response", () => {
  vi.useFakeTimers();
  try {
    const now = new Date("2099-05-01T10:00:00Z");
    vi.setSystemTime(now);
    const startsAt = new Date(now.getTime() + 10000).toISOString();
    const { result } = renderHook(() => useStarted(startsAt));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(9999));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});
