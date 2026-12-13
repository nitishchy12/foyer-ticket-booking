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

const catalog = "/api/events";
const code = () => "CAT-" + randomUUID().slice(0, 18).toUpperCase();
const future = (days) => new Date(new Date(NOW).getTime() + days * 86_400_000);
const payload = () => ({
  eventCode: code(),
  name: "The evening string quartet",
  venue: "Western Studio",
  category: "Concert",
  startsAt: future(14).toISOString(),
  ticketPrice: "42.50",
  seatsAvailable: 9,
});
let adminAuth;
let customerAuth;

beforeAll(async () => {
  adminAuth = "Bearer " + token(await makeUser("ADMIN"));
  customerAuth = "Bearer " + token(await makeUser("USER"));
});

describe("create an event", () => {
  test("persists normalized codes, exact prices, UTC instants and initial capacity", async () => {
    const body = payload();
    const response = await request(app)
      .post(catalog)
      .set("Authorization", adminAuth)
      .send({ ...body, eventCode: " " + body.eventCode.toLowerCase() + " " });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ ...body, id: expect.any(String) });
    const row = await db.event.findUniqueOrThrow({
      where: { id: response.body.id },
    });
    expect([
      row.eventCode,
      row.totalSeats,
      row.seatsAvailable,
      row.ticketPrice.toFixed(2),
      row.startsAt.toISOString(),
    ]).toEqual([body.eventCode, 9, 9, "42.50", body.startsAt]);
  });

  test("requires authentication and an administrator", async () => {
    const body = payload();
    expect((await request(app).post(catalog).send(body)).status).toBe(401);
    expect(
      (
        await request(app)
          .post(catalog)
          .set("Authorization", customerAuth)
          .send(body)
      ).status,
    ).toBe(403);
    expect(await db.event.count({ where: { eventCode: body.eventCode } })).toBe(
      0,
    );
  });

  test("database uniqueness resolves simultaneous normalized duplicates", async () => {
    const body = payload();
    const results = await Promise.all(
      [body.eventCode, body.eventCode.toLowerCase()].map((eventCode) =>
        request(app)
          .post(catalog)
          .set("Authorization", adminAuth)
          .send({ ...body, eventCode }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409).body.error.code).toBe(
      "DUPLICATE_EVENT_CODE",
    );
    expect(await db.event.count({ where: { eventCode: body.eventCode } })).toBe(
      1,
    );
  });

  test.each([
    ["eventCode", "   "],
    ["name", ""],
    ["venue", null],
    ["category", "Unlisted"],
    ["startsAt", "2028-02-30T12:00:00Z"],
    ["startsAt", "2032-01-01T12:00:00"],
    ["startsAt", null],
    ["ticketPrice", -1],
    ["ticketPrice", "1.234"],
    ["ticketPrice", ""],
    ["ticketPrice", 10000000000],
    ["seatsAvailable", -1],
    ["seatsAvailable", 2.5],
    ["seatsAvailable", "5"],
    ["seatsAvailable", 1000000001],
    ["unexpected", "field"],
  ])("rejects invalid %s = %j", async (field, value) => {
    const res = await request(app)
      .post(catalog)
      .set("Authorization", adminAuth)
      .send({ ...payload(), [field]: value });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("requires all event attributes", async () => {
    for (const field of Object.keys(payload())) {
      const body = payload();
      delete body[field];
      expect(
        (
          await request(app)
            .post(catalog)
            .set("Authorization", adminAuth)
            .send(body)
        ).status,
      ).toBe(400);
    }
  });
});

describe("event discovery", () => {
  const tag = code();
  let morning, matinee, evening, past, deleted, atBoundary;
  const search = (params) =>
    request(app)
      .get(catalog + "/search")
      .set("Authorization", customerAuth)
      .query(params);
  beforeAll(async () => {
    const day = new Date(
      future(120).toISOString().slice(0, 10) + "T00:00:00.000Z",
    ).getTime();
    const seed = (name, venue, hour, category, price, extra = {}) =>
      makeEvent({
        name: tag + " " + name,
        venue: tag + " " + venue,
        category,
        startsAt: new Date(day + hour * 3600000),
        ticketPrice: price,
        ...extra,
      });
    [morning, matinee, evening, past, deleted, atBoundary] = await Promise.all([
      seed("Brass 100%", "Grand Stage", 1, "Concert", "24.50"),
      seed("Strings", "Studio", 9, "Theatre", "31.75", { seatsAvailable: 0 }),
      seed("Strings XL", "Studio Loft", 9, "Concert", "70.05"),
      seed("Archive", "Archive", 0, "Other", "1.00", { startsAt: future(-1) }),
      seed("Removed", "Archive", 0, "Other", "1.00", {
        deletedAt: new Date(NOW),
      }),
      seed("Started", "Archive", 0, "Other", "1.00", {
        startsAt: new Date(NOW),
      }),
    ]);
  });

  test("authenticates both catalog endpoints", async () => {
    for (const path of [catalog, catalog + "/search"]) {
      expect((await request(app).get(path)).status).toBe(401);
    }
  });

  test("lists upcoming rows including sold-out, excludes removed and started events", async () => {
    const res = await request(app)
      .get(catalog)
      .set("Authorization", customerAuth)
      .query({ name: tag, pageSize: 20 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, pageSize: 20, total: 3 });
    const ids = res.body.items.map((event) => event.id);
    expect(ids).toEqual([morning.id, ...[matinee.id, evening.id].sort()]);
    expect(ids).not.toEqual(
      expect.arrayContaining([past.id, deleted.id, atBoundary.id]),
    );
    expect(
      res.body.items.find((event) => event.id === matinee.id).seatsAvailable,
    ).toBe(0);
  });

  test("stable page ordering breaks start-time ties by id", async () => {
    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) => search({ name: tag, pageSize: 1, page })),
    );
    for (const response of pages) expect(response.body.total).toBe(3);
    expect(pages.flatMap((p) => p.body.items.map((e) => e.id))).toEqual([
      morning.id,
      ...[matinee.id, evening.id].sort(),
    ]);
    expect(pages[3].body.items).toEqual([]);
  });

  test("partial name and venue are case insensitive and treat SQL wildcards as literal text", async () => {
    expect(
      (
        await search({ name: tag.toLowerCase() + " brass 100%" })
      ).body.items.map((e) => e.id),
    ).toEqual([morning.id]);
    expect((await search({ name: tag + " Brass 1_0%" })).body.items).toEqual(
      [],
    );
    expect(
      (await search({ venue: tag.toLowerCase() + " studio" })).body.total,
    ).toBe(2);
    expect(
      (await search({ venue: tag.toLowerCase() + " grand st" })).body.total,
    ).toBe(1);
  });

  test("category and price filters work independently and in combination", async () => {
    expect((await search({ name: tag, category: "cONCert" })).body.total).toBe(
      2,
    );
    expect((await search({ name: tag, minPrice: "31.75" })).body.total).toBe(2);
    expect((await search({ name: tag, maxPrice: "24.50" })).body.total).toBe(1);
    expect(
      (
        await search({
          name: tag + " Strings",
          venue: "studio",
          category: "concert",
          minPrice: "70.05",
          maxPrice: "70.05",
        })
      ).body.items.map((e) => e.id),
    ).toEqual([evening.id]);
    expect(
      (await search({ name: tag, category: "Sports" })).body.items,
    ).toEqual([]);
  });

  test("date-only end bounds cover the full UTC day; explicit instant bounds are inclusive", async () => {
    const isoDay = morning.startsAt.toISOString().slice(0, 10);
    const instant = morning.startsAt.toISOString();
    expect(
      (await search({ name: tag, startDate: isoDay, endDate: isoDay })).body
        .total,
    ).toBe(3);
    expect(
      (
        await search({ name: tag, startDate: instant, endDate: instant })
      ).body.items.map((e) => e.id),
    ).toEqual([morning.id]);
    expect(
      (
        await search({
          name: tag,
          endDate: new Date(morning.startsAt.getTime() - 1).toISOString(),
        })
      ).body.total,
    ).toBe(0);
  });

  test.each([
    { startDate: "2030-02-30" },
    { endDate: "garbage" },
    { startDate: "2028-01-02", endDate: "2028-01-01" },
    { minPrice: "10", maxPrice: "9.99" },
    { minPrice: "-1" },
    { maxPrice: "1e4" },
    { category: "Pottery" },
    { page: "0" },
    { pageSize: "101" },
    { page: "1.5" },
    { page: "1000001" },
    { sort: "random" },
  ])("rejects malformed filter or pagination %j", async (query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("administer existing events", () => {
  const put = (id, body, auth = adminAuth) =>
    request(app)
      .put(catalog + "/" + id)
      .set("Authorization", auth)
      .send(body);

  test("edits only supplied attributes and can retain its code", async () => {
    const row = await makeEvent();
    const response = await put(row.id, {
      eventCode: row.eventCode.toLowerCase(),
      venue: "Updated Hall",
      ticketPrice: "88.90",
    });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: row.id,
      eventCode: row.eventCode,
      name: row.name,
      venue: "Updated Hall",
      ticketPrice: "88.90",
    });
    expect(
      (
        await db.event.findUniqueOrThrow({ where: { id: row.id } })
      ).ticketPrice.toFixed(2),
    ).toBe("88.90");
  });

  test("refuses a duplicate code and changes nothing else", async () => {
    const [a, b] = await Promise.all([makeEvent(), makeEvent()]);
    const response = await put(a.id, {
      eventCode: b.eventCode,
      venue: "Changed Hall",
    });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("DUPLICATE_EVENT_CODE");
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: a.id } })).venue,
    ).toBe(a.venue);
  });

  test("rejects edits to inventory, unknown fields, invalid values and empty updates", async () => {
    const event = await makeEvent();
    for (const patch of [
      { seatsAvailable: 20 },
      { totalSeats: 100 },
      { deletedAt: null },
      { startsAt: new Date(NOW).toISOString() },
      { ticketPrice: "1.005" },
      {},
    ]) {
      expect((await put(event.id, patch)).status).toBe(400);
    }
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: event.id } }))
        .seatsAvailable,
    ).toBe(event.seatsAvailable);
  });

  test("enforces ownership of admin operations and validates identifiers", async () => {
    const event = await makeEvent();
    expect(
      (await put(event.id, { name: "Changed" }, customerAuth)).status,
    ).toBe(403);
    expect((await put("invalid", { venue: "Hall" })).status).toBe(400);
    expect((await put(randomUUID(), { venue: "Hall" })).status).toBe(404);
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: event.id } })).name,
    ).toBe(event.name);
  });
});

describe("archive an event", () => {
  const del = (id, auth = adminAuth) =>
    request(app)
      .delete(catalog + "/" + id)
      .set("Authorization", auth);
  test("ordinary users cannot archive events", async () => {
    const event = await makeEvent();
    expect((await del(event.id, customerAuth)).status).toBe(403);
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: event.id } })).deletedAt,
    ).toBeNull();
  });
  test("archiving hides the event, preserves it and rejects later edits", async () => {
    const tag = code();
    const row = await makeEvent({ name: tag });
    expect((await del(row.id)).status).toBe(204);
    const hidden = await request(app)
      .get(catalog + "/search")
      .set("Authorization", customerAuth)
      .query({ name: tag });
    expect(hidden.body.items).toEqual([]);
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: row.id } })).deletedAt,
    ).toEqual(new Date(NOW));
    const update = await request(app)
      .put(catalog + "/" + row.id)
      .set("Authorization", adminAuth)
      .send({ name: "Changed" });
    expect(update.status).toBe(404);
    expect(update.body.error.code).toBe("EVENT_NOT_FOUND");
    expect((await del(row.id)).status).toBe(404);
    expect((await del(randomUUID())).body.error.code).toBe("EVENT_NOT_FOUND");
  });
});

describe("seat additions", () => {
  const add = (id, body, auth = adminAuth) =>
    request(app)
      .post(catalog + "/" + id + "/add-seats")
      .set("Authorization", auth)
      .send(body);

  test("simultaneous additions persist each increment in capacity and availability", async () => {
    const event = await makeEvent({ totalSeats: 20, seatsAvailable: 10 });
    const results = await Promise.all(
      [2, 3, 4, 5].map((seats) => add(event.id, { seats })),
    );
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ seatsAvailable: 24, totalSeats: 34 });
  });

  test("rejects malformed seat additions without changing inventory", async () => {
    const event = await makeEvent();
    for (const body of [
      { seats: 0 },
      { seats: -1 },
      { seats: 1.5 },
      { seats: "3" },
      {},
      { seats: 1000000001 },
      { seats: 1, admin: true },
    ]) {
      expect((await add(event.id, body)).status).toBe(400);
    }
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({
      seatsAvailable: event.seatsAvailable,
      totalSeats: event.totalSeats,
    });
  });

  test("reserves enough integer space for outstanding tickets to be cancelled", async () => {
    const event = await makeEvent({
      seatsAvailable: 999999999,
    });
    await request(app)
      .post(catalog + "/" + event.id + "/book")
      .set("Authorization", customerAuth)
      .send({ tickets: 999999999 })
      .expect(201);
    const atLimit = await add(event.id, { seats: 1 }).expect(200);
    expect(atLimit.body).toMatchObject({
      totalSeats: 1000000000,
      seatsAvailable: 1,
    });
    const result = await add(event.id, { seats: 1 });
    expect(result.status).toBe(409);
    expect(result.body.error.code).toBe("CAPACITY_LIMIT_EXCEEDED");
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: event.id } }))
        .seatsAvailable,
    ).toBe(1);
  });

  test("protects the route and rejects missing and deleted events", async () => {
    const event = await makeEvent({ deletedAt: new Date(NOW) });
    const path = catalog + "/" + event.id + "/add-seats";
    expect((await request(app).post(path).send({ seats: 1 })).status).toBe(401);
    expect((await add(event.id, { seats: 1 }, customerAuth)).status).toBe(403);
    expect((await add(event.id, { seats: 1 })).status).toBe(404);
    expect((await add(randomUUID(), { seats: 1 })).status).toBe(404);
  });
});

describe("catalog mutations racing with a purchase", () => {
  const buy = (id) =>
    request(app)
      .post(catalog + "/" + id + "/book")
      .set("Authorization", customerAuth)
      .send({ tickets: 2 });

  test("repricing and booking agree on one complete price snapshot", async () => {
    const before = { name: "First programme", ticketPrice: "10.20" },
      after = { name: "Revised programme", ticketPrice: "41.08" };
    const event = await makeEvent({ ...before, seatsAvailable: 4 });
    const [sale, edit] = await Promise.all([
      buy(event.id),
      request(app)
        .put(catalog + "/" + event.id)
        .set("Authorization", adminAuth)
        .send(after),
    ]);
    expect(edit.status).toBe(200);
    expect(sale.status).toBe(201);
    const booked = await db.booking.findUniqueOrThrow({
      where: { id: sale.body.id },
    });
    const snapshot = [
      booked.eventSnapshot.name,
      booked.unitPrice.toFixed(2),
      booked.totalPrice.toFixed(2),
    ];
    expect([
      ["First programme", "10.20", "20.40"],
      ["Revised programme", "41.08", "82.16"],
    ]).toContainEqual(snapshot);
    expect(
      (await db.event.findUniqueOrThrow({ where: { id: event.id } }))
        .seatsAvailable,
    ).toBe(2);
    expect(await db.booking.count({ where: { eventId: event.id } })).toBe(1);
  });

  test("archiving and booking serialize into a valid inventory and history", async () => {
    const event = await makeEvent({ seatsAvailable: 4 });
    const [sale, archived] = await Promise.all([
      buy(event.id),
      request(app)
        .delete(catalog + "/" + event.id)
        .set("Authorization", adminAuth),
    ]);
    expect(archived.status).toBe(204);
    expect([201, 404]).toContain(sale.status);
    const committed = sale.status === 201;
    expect(
      await db.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).toMatchObject({ deletedAt: NOW, seatsAvailable: committed ? 2 : 4 });
    expect(
      await db.booking.count({
        where: { eventId: event.id, status: "CONFIRMED" },
      }),
    ).toBe(committed ? 1 : 0);
    const retry = await buy(event.id);
    expect(retry.status).toBe(404);
    expect(retry.body.error.code).toBe("EVENT_NOT_FOUND");
  });
});

test("a booking overlapping a seat addition preserves both inventory changes", async () => {
  const event = await makeEvent({ seatsAvailable: 4 });
  const [sale, addition] = await Promise.all([
    request(app)
      .post(catalog + "/" + event.id + "/book")
      .set("Authorization", customerAuth)
      .send({ tickets: 2 }),
    request(app)
      .post(catalog + "/" + event.id + "/add-seats")
      .set("Authorization", adminAuth)
      .send({ seats: 7 }),
  ]);
  expect(sale.status).toBe(201);
  expect(addition.status).toBe(200);
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({ seatsAvailable: 9, totalSeats: 11 });
  expect(
    await db.booking.count({
      where: { eventId: event.id, ticketCount: 2, status: "CONFIRMED" },
    }),
  ).toBe(1);
});

test("PostgreSQL independently rejects invalid inventory, price and noncanonical code", async () => {
  const event = await makeEvent();
  for (const data of [
    { seatsAvailable: -1 },
    { seatsAvailable: event.totalSeats + 1 },
    { totalSeats: 1000000001 },
    { ticketPrice: "-0.01" },
    { eventCode: event.eventCode.toLowerCase() },
  ]) {
    await expect(
      db.event.update({ where: { id: event.id }, data }),
    ).rejects.toThrow();
  }
  expect(
    await db.event.findUniqueOrThrow({ where: { id: event.id } }),
  ).toMatchObject({
    eventCode: event.eventCode,
    seatsAvailable: event.seatsAvailable,
    totalSeats: event.totalSeats,
  });
});
