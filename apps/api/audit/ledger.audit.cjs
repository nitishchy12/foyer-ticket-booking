const {
  app,
  db,
  makeEvent,
  makeUser,
  request,
  token,
} = require("../tests/harness.cjs");

// The oracle derives remaining seats from receipts and capacity. The API stores
// an updated balance, so a missing or repeated increment cannot pass by agreement.
test.each([17, 101, 2026])(
  "ticket ledger agrees after every command (seed %i)",
  async (seed) => {
    let state = seed;
    function choose(limit) {
      state = (state * 16807) % 2147483647;
      return state % limit;
    }
    const buyers = await Promise.all([makeUser(), makeUser()]);
    const credentials = buyers.map(token);
    const admin = token(await makeUser("ADMIN"));
    const event = await makeEvent({ seatsAvailable: 5 });
    const receipts = [];
    let capacity = 5;
    const available = () =>
      capacity -
      receipts
        .filter((r) => r.status === "CONFIRMED")
        .reduce((sum, r) => sum + r.ticketCount, 0);
    function post(path, bearer) {
      return request(app)
        .post("/api" + path)
        .set("Authorization", "Bearer " + bearer);
    }

    for (let step = 0; step < 40; step++) {
      const buyer = choose(2);
      const quantity = 1 + choose(6);
      const operation = choose(4);
      if (operation === 0) {
        await post("/events/" + event.id + "/add-seats", admin)
          .send({ seats: quantity })
          .expect(200);
        capacity += quantity;
      } else if (operation === 1 && receipts.length) {
        const receipt = receipts[choose(receipts.length)];
        const owns = receipt.userId === buyers[buyer].id;
        const expected = !owns
          ? 403
          : receipt.status === "CANCELLED"
            ? 409
            : 200;
        await post(
          "/bookings/" + receipt.id + "/cancel",
          credentials[buyer],
        ).expect(expected);
        if (expected === 200) receipt.status = "CANCELLED";
      } else {
        const expected = quantity <= available() ? 201 : 409;
        const result = await post(
          "/events/" + event.id + "/book",
          credentials[buyer],
        )
          .send({ tickets: quantity })
          .expect(expected);
        if (expected === 201)
          receipts.push({
            id: result.body.id,
            userId: buyers[buyer].id,
            ticketCount: quantity,
            status: "CONFIRMED",
          });
      }

      const saved = await db.event.findUniqueOrThrow({
        where: { id: event.id },
        select: { totalSeats: true, seatsAvailable: true },
      });
      expect(saved).toEqual({
        totalSeats: capacity,
        seatsAvailable: available(),
      });
      const rows = await db.booking.findMany({
        where: { eventId: event.id },
        select: { id: true, userId: true, ticketCount: true, status: true },
        orderBy: { id: "asc" },
      });
      expect(rows).toEqual(
        [...receipts].sort((a, b) => a.id.localeCompare(b.id)),
      );
    }
  },
);
