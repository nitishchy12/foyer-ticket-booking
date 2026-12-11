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
