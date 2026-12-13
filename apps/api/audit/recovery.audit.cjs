const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const { Client } = require("pg");
const {
  db,
  app,
  request,
  makeUser,
  makeEvent,
  token,
} = require("../tests/harness.cjs");

let observer, gate;
beforeAll(async () => {
  observer = new Client({ connectionString: process.env.DATABASE_URL });
  gate = new Client({ connectionString: process.env.DATABASE_URL });
  await Promise.all([observer.connect(), gate.connect()]);
  const schema =
    new URL(process.env.DATABASE_URL).searchParams.get("schema") ?? "public";
  await Promise.all(
    [observer, gate].map((client) =>
      client.query("SELECT set_config('search_path', quote_ident($1), false)", [
        schema,
      ]),
    ),
  );
});
afterAll(async () => {
  await Promise.all([observer.end(), gate.end()]);
});

function buy(api, user, id) {
  return request(api)
    .post("/api/events/" + id + "/book")
    .set("Authorization", "Bearer " + token(user))
    .send({ tickets: 1 });
}

async function assertState(id, available, confirmed, cancelled = 0) {
  const { rows } = await observer.query(
    `SELECT e."seatsAvailable" AS available, e."totalSeats" AS capacity,
        COALESCE(sum(b."ticketCount") FILTER (WHERE b.status='CONFIRMED'),0)::int AS held,
        count(b.id) FILTER (WHERE b.status='CONFIRMED')::int AS confirmed,
        count(b.id) FILTER (WHERE b.status='CANCELLED')::int AS cancelled
     FROM "Event" e LEFT JOIN "Booking" b ON b."eventId"=e.id WHERE e.id=$1 GROUP BY e.id`,
    [id],
  );
  expect(rows[0]).toMatchObject({ available, confirmed, cancelled });
  expect(rows[0].available + rows[0].held).toBe(rows[0].capacity);
}

async function waitForBlocked(pattern, minimum, applicationName = null) {
  const deadline = performance.now() + 4000;
  do {
    const { rows } = await observer.query(
      `SELECT count(*)::int AS waiting FROM pg_stat_activity
       WHERE datname=current_database() AND state='active' AND wait_event_type='Lock'
       AND query LIKE $1 AND ($2::text IS NULL OR application_name=$2)`,
      [pattern, applicationName],
    );
    if (rows[0].waiting >= minimum) return;
    await delay(15);
  } while (performance.now() < deadline);
  throw Error("PostgreSQL did not observe the requested lock wait");
}

async function lockEvent(id) {
  await gate.query("BEGIN");
  await gate.query('SELECT id FROM "Event" WHERE id=$1 FOR UPDATE', [id]);
}

test("two waiting buyers compete for a single final ticket", async () => {
  const event = await makeEvent({ seatsAvailable: 1 });
  const users = await Promise.all([makeUser(), makeUser()]);
  await lockEvent(event.id);
  const replies = Promise.all(users.map((user) => buy(app, user, event.id)));
  try {
    await waitForBlocked('SELECT id FROM "Event"%FOR UPDATE%', 2);
  } finally {
    await gate.query("ROLLBACK");
  }
  const responses = await replies;
  expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  const winner = responses.findIndex((r) => r.status === 201);
  expect(responses[1 - winner].body.error.code).toBe("INSUFFICIENT_SEATS");
  expect(
    await db.booking.findUniqueOrThrow({
      where: { id: responses[winner].body.id },
    }),
  ).toMatchObject({
    userId: users[winner].id,
    eventId: event.id,
    ticketCount: 1,
  });
  await assertState(event.id, 0, 1);
});

test("a purchase exceeding the interactive transaction deadline changes no inventory and can retry", async () => {
  const event = await makeEvent({ seatsAvailable: 1 }),
    user = await makeUser();
  await lockEvent(event.id);
  const reply = buy(app, user, event.id).then((r) => r);
  try {
    await waitForBlocked('SELECT id FROM "Event"%FOR UPDATE%', 1);
    await delay(5500); // The default Prisma interactive transaction deadline is 5 seconds.
  } finally {
    await gate.query("ROLLBACK");
  }
  const failed = await reply;
  expect(failed.status).toBe(503);
  expect(failed.body.error.code).toBe("SERVICE_UNAVAILABLE");
  await assertState(event.id, 1, 0);
  await buy(app, user, event.id).expect(201);
  await assertState(event.id, 0, 1);
});

async function startChild(applicationName) {
  const target = new URL(process.env.DATABASE_URL);
  target.searchParams.set("application_name", applicationName);
  const script = `
    const { startServer } = require("./dist/server");
    const { settings } = require("./dist/config");
    const { listener } = startServer({ ...settings(), PORT: 0 });
    listener.on("listening", () => process.send(listener.address().port));
  `;
  const child = spawn(process.execPath, ["-e", script], {
    env: { ...process.env, DATABASE_URL: target.href },
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  const [port] = await once(child, "message", {
    signal: AbortSignal.timeout(5000),
  }).catch((error) => {
    child.kill("SIGKILL");
    throw error;
  });
  return { child, api: "http://127.0.0.1:" + port };
}
async function stopChild(child) {
  const closed = once(child, "exit");
  child.kill("SIGKILL");
  await closed;
}

test("interrupted purchase rolls back and a restarted API reconciles history before retry", async () => {
  const user = await makeUser(),
    event = await makeEvent({ seatsAvailable: 1 });
  const appName = "receipt-audit-" + randomUUID();
  const first = await startChild(appName);
  let stopped = false;
  await gate.query("BEGIN");
  try {
    await gate.query('LOCK TABLE "Booking" IN ACCESS EXCLUSIVE MODE');
    const reply = buy(first.api, user, event.id).then(
      (response) => ({ status: response.status }),
      (error) => ({ error: error.code }),
    );
    // INSERT is the second application write, after the successful inventory decrement.
    await waitForBlocked('INSERT INTO %"Booking"%', 1, appName);
    await stopChild(first.child);
    stopped = true;
    expect(await reply).toEqual({ error: "ECONNRESET" });
  } finally {
    await gate.query("ROLLBACK");
    if (!stopped) await stopChild(first.child);
  }
  const second = await startChild(appName + "-again");
  try {
    await assertState(event.id, 1, 0);
    const history = () =>
      request(second.api)
        .get("/api/bookings/me")
        .set("Authorization", "Bearer " + token(user))
        .expect(200);
    expect((await history()).body).toEqual([]);
    const sale = await buy(second.api, user, event.id).expect(201);
    expect((await history()).body.map((row) => row.id)).toEqual([sale.body.id]);
    await assertState(event.id, 0, 1);
  } finally {
    await stopChild(second.child);
  }
});
