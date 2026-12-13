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
const post = (user, path, body = {}) =>
  request(app)
    .post("/api/" + path)
    .set("Authorization", "Bearer " + token(user))
    .send(body);
const cancel = (user, id) => post(user, "bookings/" + id + "/cancel");
const book = (user, event, tickets) =>
  post(user, "events/" + event.id + "/book", { tickets });
async function fixture() {
  const user = await makeUser(),
    event = await makeEvent();
  const booking = (await book(user, event, 2).expect(201)).body;
  return { event, user, booking };
}
async function inventory(id) {
  return (await db.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
}
test("owner can cancel a deleted upcoming event exactly once, and retain cancelled history", async () => {
  const { user, event, booking } = await fixture();
  await db.event.update({ where: { id: event.id }, data: { deletedAt: NOW } });
  const replies = await Promise.all([
    cancel(user, booking.id),
    cancel(user, booking.id),
  ]);
  expect(replies.map((x) => x.status).sort()).toEqual([200, 409]);
  expect(replies.find((x) => x.status === 409).body.error.code).toBe(
    "BOOKING_ALREADY_CANCELLED",
  );
  expect(await inventory(event.id)).toBe(5);
  const saved = await db.booking.findUniqueOrThrow({
    where: { id: booking.id },
  });
  expect(saved.status).toBe("CANCELLED");
  expect(saved.cancelledAt).toEqual(NOW);
  const history = await request(app)
    .get("/api/bookings/me")
    .set("Authorization", "Bearer " + token(user))
    .expect(200);
  expect(history.body[0]).toMatchObject({
    id: booking.id,
    status: "CANCELLED",
    cancelledAt: NOW.toISOString(),
  });
});
test("ownership, existence and authentication checks leave inventory untouched", async () => {
  const { user, event, booking } = await fixture();
  const denied = await cancel(await makeUser(), booking.id).expect(403);
  expect(denied.body.error.code).toBe("FORBIDDEN");
  const missing = await cancel(user, randomUUID()).expect(404);
  expect(missing.body.error.code).toBe("BOOKING_NOT_FOUND");
  await request(app)
    .post("/api/bookings/" + booking.id + "/cancel")
    .expect(401);
  expect(await inventory(event.id)).toBe(3);
});
test.each([0, -1])(
  "start boundary (%i milliseconds) blocks cancellation",
  async (offset) => {
    const { user, event, booking } = await fixture();
    await db.event.update({
      where: { id: event.id },
      data: { startsAt: new Date(NOW.getTime() + offset) },
    });
    expect((await cancel(user, booking.id).expect(409)).body.error.code).toBe(
      "EVENT_ALREADY_STARTED",
    );
    expect(await inventory(event.id)).toBe(3);
    expect(
      (await db.booking.findUniqueOrThrow({ where: { id: booking.id } }))
        .status,
    ).toBe("CONFIRMED");
  },
);
test("simultaneous booking and cancellation preserve the seat balance", async () => {
  const { user, event, booking } = await fixture();
  const results = await Promise.all([
    book(user, event, 3),
    cancel(user, booking.id),
  ]);
  expect(results.map((r) => r.status)).toEqual([201, 200]);
  expect(await inventory(event.id)).toBe(2);
  const active = await db.booking.aggregate({
    where: { eventId: event.id, status: "CONFIRMED" },
    _sum: { ticketCount: true },
  });
  expect(active._sum.ticketCount).toBe(3);
});
test("failure restoring inventory rolls the status change back", async () => {
  const { user, event, booking } = await fixture();
  await db.$executeRawUnsafe(
    'ALTER TABLE "Event" ADD CONSTRAINT fixture_reject_restore CHECK ("seatsAvailable" < 5) NOT VALID',
  );
  try {
    await cancel(user, booking.id).expect(500);
    expect(await inventory(event.id)).toBe(3);
    expect(
      await db.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).toMatchObject({ status: "CONFIRMED", cancelledAt: null });
  } finally {
    await db.$executeRawUnsafe(
      'ALTER TABLE "Event" DROP CONSTRAINT fixture_reject_restore',
    );
  }
});

test("cancellation requires JSON for a supplied body and permits a bodyless request", async () => {
  const { user, event, booking } = await fixture();
  const path = "/api/bookings/" + booking.id + "/cancel";
  const auth = "Bearer " + token(user);
  for (const chunked of [false, true]) {
    const attempt = request(app)
      .post(path)
      .set("Authorization", auth)
      .type("text");
    if (chunked) {
      attempt.set("Transfer-Encoding", "chunked");
      attempt.write("change of plans");
    } else {
      attempt.send("change of plans");
    }
    const rejected = await attempt;
    expect(rejected.status).toBe(400);
    expect(rejected.body.error.code).toBe("VALIDATION_ERROR");
    expect(await inventory(event.id)).toBe(3);
    expect(
      (await db.booking.findUniqueOrThrow({ where: { id: booking.id } }))
        .status,
    ).toBe("CONFIRMED");
  }
  const accepted = await request(app)
    .post(path)
    .set("Authorization", auth)
    .expect(200);
  expect(accepted.body.status).toBe("CANCELLED");
  expect(await inventory(event.id)).toBe(5);
});

test("empty chunked cancellation restores the same inventory as an empty fixed-length request", async () => {
  const { user, event, booking } = await fixture();
  const accepted = await request(app)
    .post("/api/bookings/" + booking.id + "/cancel")
    .set("Authorization", "Bearer " + token(user))
    .set("Transfer-Encoding", "chunked")
    .expect(200);
  expect(accepted.body.status).toBe("CANCELLED");
  expect(await inventory(event.id)).toBe(5);
});
