const { randomUUID } = require("node:crypto");
const {
  db,
  app,
  request,
  token,
  makeUser,
  makeEvent,
  NOW,
} = require("./harness.cjs");
const path = (id) => "/api/events/" + id + "/book";
const book = (user, id, body) =>
  request(app)
    .post(path(id))
    .set("Authorization", "Bearer " + token(user))
    .send(body);
const remaining = async (id) =>
  (await db.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
test("exact inventory purchase stores the quantity and exact decimal price", async () => {
  const [user, event] = await Promise.all([
    makeUser(),
    makeEvent({ seatsAvailable: 3, ticketPrice: "19.99" }),
  ]);
  const { body } = await book(user, event.id, { tickets: 3 }).expect(201);
  expect(body).toMatchObject({
    userId: user.id,
    eventId: event.id,
    ticketCount: 3,
    unitPrice: "19.99",
    totalPrice: "59.97",
    status: "CONFIRMED",
    cancelledAt: null,
    bookedAt: NOW.toISOString(),
    event: { name: event.name },
  });
  const saved = await db.booking.findUniqueOrThrow({ where: { id: body.id } });
  expect(saved.bookedAt).toEqual(NOW);
  expect(saved.totalPrice.toFixed(2)).toBe("59.97");
  expect(await remaining(event.id)).toBe(0);
  await book(user, event.id, { tickets: 1 }).expect(409);
});
test.each([
  { tickets: 0 },
  { tickets: -1 },
  { tickets: 1.5 },
  {},
  { tickets: "1" },
  { tickets: 1000000001 },
  { tickets: 1, totalPrice: "0.00" },
])("invalid booking %j changes nothing", async (body) => {
  const [user, event] = await Promise.all([makeUser(), makeEvent()]);
  await book(user, event.id, body).expect(400);
  expect(await remaining(event.id)).toBe(5);
  expect(await db.booking.count({ where: { eventId: event.id } })).toBe(0);
});
test("missing, deleted, started and insufficient events cannot be booked", async () => {
  const user = await makeUser();
  for (const [change, quantity, status, code] of [
    [{ deletedAt: NOW }, 1, 404, "EVENT_NOT_FOUND"],
    [{ startsAt: NOW }, 1, 409, "EVENT_ALREADY_STARTED"],
    [
      { startsAt: new Date(NOW.getTime() - 1) },
      1,
      409,
      "EVENT_ALREADY_STARTED",
    ],
    [{}, 6, 409, "INSUFFICIENT_SEATS"],
  ]) {
    const event = await makeEvent(change);
    const response = await book(user, event.id, { tickets: quantity }).expect(
      status,
    );
    expect(response.body.error.code).toBe(code);
    expect(await remaining(event.id)).toBe(5);
  }
  await book(user, randomUUID(), { tickets: 1 }).expect(404);
  await request(app).post(path(randomUUID())).send({ tickets: 1 }).expect(401);
});
test("ten distinct users contend for five seats: five purchases, five conflicts, zero seats", async () => {
  const users = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
  const event = await makeEvent();
  const responses = await Promise.all(
    users.map((user) => book(user, event.id, { tickets: 1 })),
  );
  expect(responses.filter((r) => r.status === 201)).toHaveLength(5);
  const conflicts = responses.filter((r) => r.status === 409);
  expect(conflicts).toHaveLength(5);
  expect(
    conflicts.every((r) => r.body.error.code === "INSUFFICIENT_SEATS"),
  ).toBe(true);
  expect(
    await db.booking.count({
      where: { eventId: event.id, status: "CONFIRMED" },
    }),
  ).toBe(5);
  expect(await remaining(event.id)).toBe(0);
});
test("failed booking insert rolls inventory deduction back", async () => {
  const user = await makeUser(),
    event = await makeEvent();
  // A test-only database constraint rejects the second write in the transaction.
  await db.$executeRawUnsafe(
    'ALTER TABLE "Booking" ADD CONSTRAINT fixture_reject_insert CHECK (false) NOT VALID',
  );
  try {
    await book(user, event.id, { tickets: 2 }).expect(500);
    expect(await remaining(event.id)).toBe(5);
    expect(await db.booking.count({ where: { eventId: event.id } })).toBe(0);
  } finally {
    await db.$executeRawUnsafe(
      'ALTER TABLE "Booking" DROP CONSTRAINT fixture_reject_insert',
    );
  }
});
test("large valid quantities retain every paisa at the upper price boundary", async () => {
  const event = await makeEvent({
    seatsAvailable: 999999999,
    ticketPrice: "9999999999.99",
  });
  const response = await book(await makeUser(), event.id, {
    tickets: 999999999,
  }).expect(201);
  expect(response.body.totalPrice).toBe("9999999989990000000.01");
  expect(
    (
      await db.booking.findUniqueOrThrow({ where: { id: response.body.id } })
    ).totalPrice.toFixed(2),
  ).toBe("9999999989990000000.01");
});
