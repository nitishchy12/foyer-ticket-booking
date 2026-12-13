const { Client } = require("pg");
const {
  db,
  app,
  request,
  token,
  makeUser,
  makeEvent,
  ctx,
  NOW,
} = require("../tests/harness.cjs");
const { createApp } = require("../dist/app");

let gate, observer;
beforeAll(async () => {
  const options = { connectionString: process.env.DATABASE_URL };
  gate = new Client(options);
  observer = new Client(options);
  await Promise.all([gate.connect(), observer.connect()]);
});
afterAll(async () => {
  await Promise.all([gate.end(), observer.end()]);
});

const post = (user, route, body = {}, api = app) =>
  request(api)
    .post("/api/" + route)
    .set("Authorization", "Bearer " + token(user))
    .send(body);
const buy = (user, event, tickets = 1, api = app) =>
  post(user, "events/" + event.id + "/book", { tickets }, api);
const cancel = (user, bookingId) =>
  post(user, "bookings/" + bookingId + "/cancel");

// Hold the actual event row until PostgreSQL observes the requested number of
// other transactions waiting for it. Works in the dedicated single-suite DB.
async function contend(eventId, requests, beforeRelease) {
  await gate.query("BEGIN");
  let pending;
  try {
    await gate.query('SELECT id FROM "Event" WHERE id = $1 FOR UPDATE', [
      eventId,
    ]);
    pending = Promise.allSettled(requests);
    const deadline = Date.now() + 4000;
    let waiting = 0;
    do {
      const { rows } = await observer.query(
        `SELECT count(*)::int AS waiting FROM pg_stat_activity
         WHERE datname = current_database() AND state = 'active'
           AND wait_event_type = 'Lock' AND query LIKE 'SELECT id FROM "Event"%FOR UPDATE%'`,
      );
      waiting = rows[0].waiting;
    } while (waiting < 2 && Date.now() < deadline);
    expect(waiting).toBeGreaterThanOrEqual(2);
    beforeRelease?.();
  } finally {
    await gate.query("ROLLBACK");
    if (pending) await pending;
  }
  return (await pending).map((outcome) => {
    if (outcome.status === "rejected") throw outcome.reason;
    return outcome.value;
  });
}

async function inventory(eventId) {
  const { rows } = await observer.query(
    `SELECT e."seatsAvailable" AS available, e."totalSeats" AS capacity,
            count(b.id)::int AS receipts,
            COALESCE(sum(b."ticketCount") FILTER (WHERE b.status = 'CONFIRMED'), 0)::int AS held,
            count(b.id) FILTER (WHERE b.status = 'CANCELLED')::int AS cancelled
     FROM "Event" e LEFT JOIN "Booking" b ON b."eventId" = e.id
     WHERE e.id = $1 GROUP BY e.id`,
    [eventId],
  );
  expect(rows[0].available + rows[0].held).toBe(rows[0].capacity);
  return rows[0];
}

test.each([
  [10, 5, 10],
  [100, 23, 100],
  [20, 7, 1],
])(
  "%i purchase attempts for %i seats by %i accounts conserve inventory",
  async (attempts, seats, accounts) => {
    const users = await Promise.all(
      Array.from({ length: accounts }, () => makeUser()),
    );
    const event = await makeEvent({ seatsAvailable: seats });
    const responses = await contend(
      event.id,
      Array.from({ length: attempts }, (_, i) =>
        buy(users[i % accounts], event),
      ),
    );
    responses.forEach((response, i) => {
      if (response.status === 201)
        expect(response.body.userId).toBe(users[i % accounts].id);
    });
    const sales = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter(
      (r) => r.status === 409 && r.body.error.code === "INSUFFICIENT_SEATS",
    );
    expect(sales).toHaveLength(seats);
    expect(conflicts).toHaveLength(attempts - seats);
    expect(await inventory(event.id)).toEqual({
      capacity: seats,
      available: 0,
      held: seats,
      receipts: seats,
      cancelled: 0,
    });
    const stored = await db.booking.findMany({
      where: { eventId: event.id },
      select: { id: true, userId: true },
    });
    expect(stored.map((b) => [b.id, b.userId]).sort()).toEqual(
      sales.map((r) => [r.body.id, r.body.userId]).sort(),
    );
  },
);

test("concurrent owner cancellations and non-owner attempts release the reservation once", async () => {
  const owner = await makeUser(),
    other = await makeUser(),
    event = await makeEvent();
  const { body } = await buy(owner, event, 5).expect(201);
  const attempts = [...Array(15).fill(owner), ...Array(5).fill(other)].map(
    (user) => cancel(user, body.id),
  );
  const responses = await contend(event.id, attempts);
  expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
  expect(
    responses.filter(
      (r) =>
        r.status === 409 && r.body.error.code === "BOOKING_ALREADY_CANCELLED",
    ),
  ).toHaveLength(14);
  expect(responses.slice(15).every((r) => r.status === 403)).toBe(true);
  expect(await inventory(event.id)).toEqual({
    capacity: 5,
    available: 5,
    held: 0,
    receipts: 1,
    cancelled: 1,
  });
});

test("mixed inventory, price, purchase and release operations produce a serial outcome", async () => {
  const user = await makeUser(),
    admin = await makeUser("ADMIN"),
    event = await makeEvent({ seatsAvailable: 20 });
  const { body } = await buy(user, event, 4).expect(201);
  const change = request(app)
    .put("/api/events/" + event.id)
    .set("Authorization", "Bearer " + token(admin))
    .send({ name: "Evening recital", ticketPrice: "17.70" });
  const responses = await contend(event.id, [
    change,
    post(admin, "events/" + event.id + "/add-seats", { seats: 4 }),
    cancel(user, body.id),
    ...Array.from({ length: 12 }, () => buy(user, event)),
  ]);
  expect(responses.map((r) => r.status)).toEqual([
    200,
    200,
    200,
    ...Array(12).fill(201),
  ]);
  expect(await inventory(event.id)).toEqual({
    capacity: 24,
    available: 12,
    held: 12,
    receipts: 13,
    cancelled: 1,
  });
  const receipts = await db.booking.findMany({ where: { eventId: event.id } });
  for (const receipt of receipts) {
    const expectedUnit =
      receipt.eventSnapshot.name === "Recital" ? "12.55" : "17.70";
    expect(["Recital", "Evening recital"]).toContain(
      receipt.eventSnapshot.name,
    );
    expect(receipt.unitPrice.toFixed(2)).toBe(expectedUnit);
    expect(receipt.totalPrice.toFixed(2)).toBe(
      receipt.id === body.id ? "50.20" : expectedUnit,
    );
  }
});

test("purchase and cancellation see the clock after acquiring the event lock", async () => {
  const user = await makeUser(),
    event = await makeEvent();
  const { body } = await buy(user, event, 2).expect(201);
  let current = NOW;
  const api = createApp({ ...ctx, now: () => current });
  const results = await contend(
    event.id,
    [
      buy(user, event, 1, api),
      post(user, "bookings/" + body.id + "/cancel", {}, api),
    ],
    () => {
      current = event.startsAt;
    },
  );
  for (const r of results) {
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("EVENT_ALREADY_STARTED");
  }
  expect(await inventory(event.id)).toEqual({
    capacity: 5,
    available: 3,
    held: 2,
    receipts: 1,
    cancelled: 0,
  });
});
