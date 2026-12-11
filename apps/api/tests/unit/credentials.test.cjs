const { emailSchema, passwordSchema, nameSchema } = require("../../dist/auth");
test("email normalization and trimmed names retain attendee identity", () => {
  expect(emailSchema.parse("  Attendee@EXAMPLE.TEST ")).toBe(
    "attendee@example.test",
  );
  expect(nameSchema.parse("  Jo María  ")).toBe("Jo María");
  expect(nameSchema.safeParse("  ").success).toBe(false);
});
test("password length boundaries preserve intentional whitespace", () => {
  for (const length of [12, 128]) {
    const value = " " + "x".repeat(length - 2) + " ";
    expect(passwordSchema.parse(value)).toBe(value);
  }
  for (const length of [0, 11, 129])
    expect(passwordSchema.safeParse("x".repeat(length)).success).toBe(false);
});
