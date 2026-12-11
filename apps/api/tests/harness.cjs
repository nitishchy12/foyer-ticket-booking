require("dotenv").config({ path: "../../.env.test", quiet: true });
const { randomBytes, randomUUID } = require("node:crypto");
const { settings, database } = require("../dist/config");
const { createApp } = require("../dist/app");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const env = settings();
const url = new URL(env.DATABASE_URL);
if (
  url.pathname !== "/event_test" ||
  !["localhost", "127.0.0.1", "postgres"].includes(url.hostname)
)
  throw Error("Tests require a local event_test database.");
const db = database(env.DATABASE_URL);
const NOW = new Date("2032-06-15T12:00:00Z");
const ctx = { db, now: () => new Date(NOW), jwtSecret: env.JWT_SECRET };
const app = createApp(ctx);
function token(user) {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: "HS256",
    issuer: "turnstile",
    audience: "turnstile-web",
    subject: user.id,
    expiresIn: "1h",
  });
}
function makeUser(role = "USER") {
  return db.user.create({
    data: {
      email: randomUUID() + "@example.test",
      name: "Test attendee",
      passwordHash: randomBytes(32).toString("hex"),
      role,
    },
  });
}
function makeEvent(overrides = {}) {
  const seats = overrides.seatsAvailable ?? 5;
  return db.event.create({
    data: {
      eventCode: "E-" + randomUUID().toUpperCase(),
      name: "Recital",
      venue: "Main stage",
      category: "Concert",
      startsAt: new Date("2032-08-01T12:00:00Z"),
      ticketPrice: "12.55",
      totalSeats: seats,
      seatsAvailable: seats,
      ...overrides,
    },
  });
}
beforeAll(async () => {
  await db.booking.deleteMany();
  await db.event.deleteMany();
  await db.user.deleteMany();
});
afterAll(() => db.$disconnect());
module.exports = { db, app, request, token, makeUser, makeEvent, NOW, ctx };
