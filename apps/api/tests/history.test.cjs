const {
  db,
  app,
  request,
  token,
  makeUser,
  makeEvent,
} = require("./harness.cjs");
test("history is owner-scoped and retains purchased details after catalog changes and removal", async () => {
  const a = await makeUser(),
    b = await makeUser(),
    event = await makeEvent();
  const history = (user) =>
    request(app)
      .get("/api/bookings/me")
      .set("Authorization", "Bearer " + token(user));
  const buy = (user) =>
    request(app)
      .post("/api/events/" + event.id + "/book")
      .set("Authorization", "Bearer " + token(user))
      .send({ tickets: 1 });
  expect((await history(a).expect(200)).body).toEqual([]);
  const own = (await buy(a).expect(201)).body;
  await buy(b).expect(201);
  const later = new Date("2034-01-01T12:00:00Z");
  await db.event.update({
    where: { id: event.id },
    data: {
      name: "Rescheduled",
      ticketPrice: "22.00",
      startsAt: later,
      deletedAt: new Date(),
    },
  });
  const list = (await history(a).expect(200)).body;
  expect(list).toEqual([
    expect.objectContaining({
      id: own.id,
      status: "CONFIRMED",
      unitPrice: "12.55",
      totalPrice: "12.55",
      eventStartsAt: later.toISOString(),
      event: expect.objectContaining({
        name: event.name,
        startsAt: event.startsAt.toISOString(),
      }),
    }),
  ]);
  await request(app).get("/api/bookings/me").expect(401);
});
