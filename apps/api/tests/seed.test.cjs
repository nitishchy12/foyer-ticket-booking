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
test("existing admin credentials and demo stock survive repeated seed invocations", async () => {
  const { seed } = require("../dist/seed");
  const admin = await makeUser("ADMIN");
  const inputs = {
    ADMIN_EMAIL: admin.email,
    ADMIN_PASSWORD: randomBytes(24).toString("hex"),
  };
  await seed(db, [], inputs);
  expect(
    (await db.user.findUniqueOrThrow({ where: { id: admin.id } })).passwordHash,
  ).toBe(admin.passwordHash);
  const buyer = await makeUser();
  await expect(
    seed(db, [], { ...inputs, ADMIN_EMAIL: buyer.email }),
  ).rejects.toThrow("ordinary account");
  await seed(db, ["--demo"], {});
  const count = await db.event.count();
  await seed(db, ["--demo"], {});
  expect(await db.event.count()).toBe(count);
  await expect(seed(db, ["--unknown"], {})).rejects.toThrow(
    "Unknown seed command",
  );
});
