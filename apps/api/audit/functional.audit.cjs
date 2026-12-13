const { randomBytes, randomUUID } = require("node:crypto");
const { createApp } = require("../dist/app");
const {
  app,
  ctx,
  db,
  makeUser,
  NOW,
  request,
  token,
} = require("../tests/harness.cjs");

let buyer, admin;
beforeAll(async () => {
  buyer = token(await makeUser());
  admin = token(await makeUser("ADMIN"));
});
const api = (method, path, bearer = buyer, server = app) =>
  request(server)
    [method](path)
    .set("Authorization", "Bearer " + bearer);
const payload = (changes = {}) => ({
  eventCode: "SHOW-" + randomUUID().slice(0, 12),
  name: "Sunset recital",
  venue: "Main studio",
  category: "Theatre",
  startsAt: "2036-03-01T00:00:00.000Z",
  ticketPrice: "40.08",
  seatsAvailable: 3,
  ...changes,
});
async function create(changes = {}) {
  return (
    await api("post", "/api/events", admin).send(payload(changes)).expect(201)
  ).body;
}
const buy = (id, body) => api("post", "/api/events/" + id + "/book").send(body);
const cancel = (id, bearer = buyer) =>
  api("post", "/api/bookings/" + id + "/cancel", bearer);
const row = (id) => db.event.findUniqueOrThrow({ where: { id } });
const password = () => randomBytes(24).toString("hex");

test("H01 registered Unicode identity survives login, normalization and the empty history response", async () => {
  const email = randomUUID() + "@example.test",
    pass = password();
  const registered = await request(app)
    .post("/api/auth/register")
    .send({
      name: "\u2003Zoë 🎭\u00a0",
      email: " " + email.toUpperCase() + " ",
      password: pass,
    })
    .expect(201);
  expect(registered.body.user).toEqual({
    id: expect.any(String),
    email,
    name: "Zoë 🎭",
    role: "USER",
  });
  const login = await request(app)
    .post("/api/auth/login")
    .send({ email, password: pass })
    .expect(200);
  expect(login.body.user).toEqual(registered.body.user);
  expect(
    (await api("get", "/api/bookings/me", login.body.token).expect(200)).body,
  ).toEqual([]);
});
test.each([
  ["H02", {}],
  ["H03", { tickets: null }],
  ["H04", { tickets: false }],
  ["H05", { tickets: "2" }],
  ["H06", { tickets: 0 }],
  ["H07", { tickets: -2 }],
  ["H08", { tickets: 1.01 }],
  ["H09", { tickets: 1000000001 }],
  ["H10", { tickets: 2 ** 53 }],
  ["H11", { tickets: 1, totalPrice: "0.01" }],
])(
  "%s invalid purchase input preserves inventory and receipt count",
  async (_id, body) => {
    const event = await create();
    const r = await buy(event.id, body).expect(400);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
    expect((await row(event.id)).seatsAvailable).toBe(3);
    expect(await db.booking.count({ where: { eventId: event.id } })).toBe(0);
  },
);
test.each([
  ["H12", "application/json", '{"email":'],
  ["H13", "application/json; charset=iso-8859-1", "{}"],
  ["H14", "text/plain", "hello"],
  ["H15", "application/json", JSON.stringify({ name: "x".repeat(17 * 1024) })],
])(
  "%s invalid request representation returns a stable client error",
  async (_id, type, content) => {
    const res = await request(app)
      .post("/api/auth/register")
      .set("Content-Type", type)
      .send(content)
      .expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  },
);
test.each([
  [
    "H16",
    "post",
    "/api/events/bad-id/book",
    { tickets: 1 },
    400,
    "VALIDATION_ERROR",
  ],
  [
    "H17",
    "post",
    "/api/events/" + randomUUID() + "/book",
    { tickets: 1 },
    404,
    "EVENT_NOT_FOUND",
  ],
  [
    "H18",
    "post",
    "/api/bookings/" + randomUUID() + "/cancel",
    {},
    404,
    "BOOKING_NOT_FOUND",
  ],
  ["H19", "patch", "/api/events/" + randomUUID(), {}, 404, "NOT_FOUND"],
])(
  "%s invalid identifier, absent resource or unsupported method",
  async (_id, method, path, body, status, code) => {
    const res = await api(method, path).send(body).expect(status);
    expect(res.body.error.code).toBe(code);
  },
);
test.each([
  ["H20", { startsAt: "2036-02-30T15:15:00Z" }],
  ["H21", { startsAt: "2036-02-29T15:15:00" }],
  ["H22", { startsAt: NOW.toISOString() }],
  ["H23", { startsAt: new Date(NOW.getTime() - 1).toISOString() }],
  ["H24", { name: "\u00a0\u2003" }],
])(
  "%s invalid catalog data is rejected before insertion",
  async (_id, changes) => {
    const body = payload(changes);
    const res = await api("post", "/api/events", admin).send(body).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(
      await db.event.count({
        where: { eventCode: body.eventCode.toUpperCase() },
      }),
    ).toBe(0);
  },
);
test("H25 midnight UTC bounds include the final millisecond of leap day across an offset", async () => {
  const name = randomUUID(),
    a = await create({
      name,
      startsAt: "2036-03-01T05:29:59.999+05:30",
      seatsAvailable: 0,
    });
  await create({ name, startsAt: "2036-03-01T05:30:00.000+05:30" });
  const result = await api("get", "/api/events/search")
    .query({ name, startDate: "2036-02-29", endDate: "2036-02-29" })
    .expect(200);
  expect(
    result.body.items.map((e) => [e.id, e.startsAt, e.seatsAvailable]),
  ).toEqual([[a.id, "2036-02-29T23:59:59.999Z", 0]]);
});
test("H26 adding inventory up to exactly one billion permits a maximum-quantity maximum-price sale", async () => {
  const event = await create({
    seatsAvailable: 999999999,
    ticketPrice: "9999999999.99",
  });
  const add = await api("post", "/api/events/" + event.id + "/add-seats", admin)
    .send({ seats: 1 })
    .expect(200);
  expect([add.body.totalSeats, add.body.seatsAvailable]).toEqual([
    1000000000, 1000000000,
  ]);
  const sale = await buy(event.id, { tickets: 1000000000 }).expect(201);
  expect(sale.body.totalPrice).toBe("9999999999990000000.00");
  expect((await row(event.id)).seatsAvailable).toBe(0);
  await cancel(sale.body.id).expect(200);
  expect((await row(event.id)).seatsAvailable).toBe(1000000000);
});
test("H27 archive retains purchased metadata, private history and a single refund", async () => {
  const event = await create(),
    sale = (await buy(event.id, { tickets: 2 }).expect(201)).body;
  await api("put", "/api/events/" + event.id, admin)
    .send({ name: "Late show", ticketPrice: 1.01 })
    .expect(200);
  await api("delete", "/api/events/" + event.id, admin).expect(204);
  expect(
    (await buy(event.id, { tickets: 1 }).expect(404)).body.error.code,
  ).toBe("EVENT_NOT_FOUND");
  const stranger = token(await makeUser());
  expect(
    (await api("get", "/api/bookings/me", stranger).expect(200)).body,
  ).toEqual([]);
  expect((await cancel(sale.id, stranger).expect(403)).body.error.code).toBe(
    "FORBIDDEN",
  );
  await cancel(sale.id).expect(200);
  expect((await cancel(sale.id).expect(409)).body.error.code).toBe(
    "BOOKING_ALREADY_CANCELLED",
  );
  const history = await api("get", "/api/bookings/me").expect(200);
  expect(history.body.find((r) => r.id === sale.id)).toMatchObject({
    status: "CANCELLED",
    totalPrice: "80.16",
    event: { name: "Sunset recital" },
  });
  expect((await row(event.id)).seatsAvailable).toBe(3);
});
test("H28 maximum valid catalog page is empty and retains the total", async () => {
  const event = await create({ name: randomUUID() });
  const page = await api("get", "/api/events/search")
    .query({ name: event.name, page: "1000000", pageSize: "100" })
    .expect(200);
  expect(page.body).toEqual({
    items: [],
    total: 1,
    page: 1000000,
    pageSize: 100,
  });
});
test("H29 instant of start blocks both a second purchase and cancellation", async () => {
  const event = await create(),
    receipt = (await buy(event.id, { tickets: 1 }).expect(201)).body;
  const later = createApp({ ...ctx, now: () => new Date(event.startsAt) });
  for (const [path, data] of [
    ["/api/events/" + event.id + "/book", { tickets: 1 }],
    ["/api/bookings/" + receipt.id + "/cancel", {}],
  ]) {
    const res = await api("post", path, buyer, later).send(data).expect(409);
    expect(res.body.error.code).toBe("EVENT_ALREADY_STARTED");
  }
  expect((await row(event.id)).seatsAvailable).toBe(2);
  expect(
    (await db.booking.findUniqueOrThrow({ where: { id: receipt.id } })).status,
  ).toBe("CONFIRMED");
});
test("H30 distinct successful purchase commands exhaust capacity and then reject", async () => {
  const event = await create({ seatsAvailable: 2 });
  const a = await buy(event.id, { tickets: 1 }).expect(201),
    b = await buy(event.id, { tickets: 1 }).expect(201);
  expect(a.body.id).not.toBe(b.body.id);
  expect(
    (await buy(event.id, { tickets: 1 }).expect(409)).body.error.code,
  ).toBe("INSUFFICIENT_SEATS");
  expect(await db.booking.count({ where: { eventId: event.id } })).toBe(2);
  expect((await row(event.id)).seatsAvailable).toBe(0);
});
