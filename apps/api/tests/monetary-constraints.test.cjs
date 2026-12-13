const { Client } = require("pg");
const { app, request, token, makeUser, makeEvent } = require("./harness.cjs");

let connection, eventId, bookingId;
beforeAll(async () => {
  const event = await makeEvent();
  const user = await makeUser();
  const sale = await request(app)
    .post("/api/events/" + event.id + "/book")
    .set("Authorization", "Bearer " + token(user))
    .send({ tickets: 1 })
    .expect(201);
  eventId = event.id;
  bookingId = sale.body.id;
  connection = new Client({ connectionString: process.env.DATABASE_URL });
  await connection.connect();
  const schema =
    new URL(process.env.DATABASE_URL).searchParams.get("schema") ?? "public";
  await connection.query(
    "SELECT set_config('search_path', quote_ident($1), false)",
    [schema],
  );
});
afterAll(() => connection?.end());

test.each([
  [
    "event price",
    'UPDATE "Event" SET "ticketPrice" = \'NaN\' WHERE id = $1',
    () => eventId,
  ],
  [
    "booking unit and total price",
    'UPDATE "Booking" SET "unitPrice" = \'NaN\', "totalPrice" = \'NaN\' WHERE id = $1',
    () => bookingId,
  ],
])("PostgreSQL rejects a nonfinite %s", async (_label, update, id) => {
  await connection.query("BEGIN");
  try {
    await expect(connection.query(update, [id()])).rejects.toMatchObject({
      code: "23514",
    });
  } finally {
    await connection.query("ROLLBACK");
  }
});
