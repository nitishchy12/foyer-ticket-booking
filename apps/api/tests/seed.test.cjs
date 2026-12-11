const { spawnSync } = require("node:child_process");
const { randomBytes, randomUUID } = require("node:crypto");
const { db, makeUser } = require("./harness.cjs");
const run = (env, args = []) =>
  spawnSync(process.execPath, ["dist/seed.js", ...args], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
test("admin provisioning is repeatable and never promotes an existing attendee", async () => {
  const password = randomBytes(24).toString("hex");
  const env = {
    ADMIN_NAME: "Local reviewer",
    ADMIN_EMAIL: randomUUID() + "@example.test",
    ADMIN_PASSWORD: password,
  };
  expect(run(env).status).toBe(0);
  expect(run(env).status).toBe(0);
  expect(
    await db.user.findUniqueOrThrow({ where: { email: env.ADMIN_EMAIL } }),
  ).toMatchObject({ role: "ADMIN" });
  const regular = await makeUser();
  expect(run({ ...env, ADMIN_EMAIL: regular.email }).status).toBe(1);
  expect(
    (await db.user.findUniqueOrThrow({ where: { id: regular.id } })).role,
  ).toBe("USER");
});
test("demo seed populates the real catalog without resetting existing stock", async () => {
  expect(run({}, ["--demo"]).status).toBe(0);
  const first = await db.event.findFirstOrThrow({
    where: { eventCode: { startsWith: "FOYER-" } },
  });
  await db.event.update({
    where: { id: first.id },
    data: { seatsAvailable: 0 },
  });
  expect(run({}, ["--demo"]).status).toBe(0);
  expect(
    (await db.event.findUniqueOrThrow({ where: { id: first.id } }))
      .seatsAvailable,
  ).toBe(0);
});
