import { test, expect } from "vitest";
import { estimate, money } from "../src/lib/api";
test("highest-value ticket orders preserve every paisa in displayed prices", () => {
  const total = estimate("9999999999.99", 999999999);
  expect(total).toBe("9999999989990000000.01");
  expect(money(total)).toBe("₹99,99,99,99,89,99,00,00,000.01");
});
