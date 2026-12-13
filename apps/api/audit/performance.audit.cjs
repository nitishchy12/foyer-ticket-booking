const assert = require("node:assert/strict");
const testDatabaseUrl = require("../../../scripts/test-database.cjs");
const { fork } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { Client } = require("pg");
const { setTimeout: delay } = require("node:timers/promises");

async function run() {
  const target = testDatabaseUrl(process.env.DATABASE_URL, "foyer_perf_test");
  assert(["localhost", "127.0.0.1"].includes(target.hostname));
  const sql = new Client({ connectionString: target.href });
  await sql.connect();
  let child;
  try {
    const {
      rows: [counts],
    } = await sql.query(
      'SELECT (SELECT count(*) FROM "Event")+(SELECT count(*) FROM "Booking")+(SELECT count(*) FROM "User") AS n',
    );
    assert.equal(
      counts.n,
      "0",
      "Use a new, migrated foyer_perf_test database for each run",
    );
    await sql.query("CREATE EXTENSION IF NOT EXISTS pg_stat_statements");
    target.searchParams.set("application_name", "foyer-perf-http");
    child = fork(__filename, ["--server"], {
      env: { ...process.env, DATABASE_URL: target.href },
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    const [port] = await once(child, "message", {
      signal: AbortSignal.timeout(10000),
    });
    const base = "http://127.0.0.1:" + port + "/api";
    const registration = await fetch(base + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Load attendee",
        email: "load@example.test",
        password: randomBytes(24).toString("hex"),
      }),
    });
    assert.equal(registration.status, 201);
    const { user, token } = await registration.json();
    await seed(sql, user.id);
    const {
      rows: [hot],
    } = await sql.query(
      'SELECT id,"seatsAvailable" AS available FROM "Event" WHERE "eventCode"=\'PERF-1\'',
    );
    const headers = {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    };
    const plans = {};
    for (const [name, query, args] of [
      [
        "catalog",
        'SELECT * FROM "Event" WHERE "deletedAt" IS NULL AND "startsAt">now() ORDER BY "startsAt",id LIMIT 12',
        [],
      ],
      [
        "count",
        'SELECT count(*) FROM "Event" WHERE "deletedAt" IS NULL AND "startsAt">now()',
        [],
      ],
      [
        "search",
        'SELECT count(*) FROM "Event" WHERE "deletedAt" IS NULL AND "startsAt">now() AND name ILIKE $1',
        ["%Quartet%"],
      ],
      [
        "history",
        'SELECT * FROM "Booking" WHERE "userId"=$1 ORDER BY "bookedAt" DESC,id DESC',
        [user.id],
      ],
      ["eventLock", 'SELECT id FROM "Event" WHERE id=$1 FOR UPDATE', [hot.id]],
    ]) {
      const { rows } = await sql.query(
        "EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " + query,
        args,
      );
      plans[name] = rows[0]["QUERY PLAN"][0];
    }
    console.log(JSON.stringify({ plans }));
    const stats = async () =>
      (
        await sql.query(
          `SELECT query,calls::int FROM pg_stat_statements WHERE dbid=(SELECT oid FROM pg_database WHERE datname=current_database()) AND query LIKE 'SELECT%"public".%'`,
        )
      ).rows;
    const before = new Map((await stats()).map((s) => [s.query, s.calls]));
    const check = await fetch(base + "/bookings/me", { headers });
    assert.equal(check.status, 200);
    assert.equal((await check.json()).length, 32);
    console.log(
      JSON.stringify({
        historyQueries: (await stats())
          .filter((x) => x.calls > (before.get(x.query) ?? 0))
          .map((x) => ({
            query: x.query,
            calls: x.calls - (before.get(x.query) ?? 0),
          })),
      }),
    );
    for (const [name, path, n, workers, expected] of [
      ["catalog", "/events", 2000, 8, 200],
      ["search", "/events/search?name=quartet", 1500, 8, 200],
      ["history", "/bookings/me", 1500, 8, 200],
      ["purchase-serial", "/events/" + hot.id + "/book", 250, 1, 201],
      ["purchase-hot", "/events/" + hot.id + "/book", 500, 16, 201],
    ]) {
      const init =
        expected === 201
          ? { method: "POST", headers, body: '{"tickets":1}' }
          : { headers };
      async function call() {
        const response = await fetch(base + path, init);
        await response.json();
        return response.status;
      }
      for (let i = 0; i < 8; i++) assert.equal(await call(), expected);
      const latencies = [],
        statuses = {};
      const resources = async () => {
        const result = once(child, "message");
        child.send("usage");
        return (await result)[0];
      };
      const initial = await resources();
      let next = 0;
      let sampling = true;
      const usage = { samples: 0, peakSessions: 0, peakLockWaiters: 0 };
      async function sample() {
        while (sampling) {
          const {
            rows: [row],
          } = await sql.query(`SELECT count(*)::int AS sessions,
            count(*) FILTER (WHERE wait_event_type='Lock')::int AS waiters
            FROM pg_stat_activity WHERE datname=current_database() AND application_name='foyer-perf-http'`);
          usage.samples++;
          usage.peakSessions = Math.max(usage.peakSessions, row.sessions);
          usage.peakLockWaiters = Math.max(usage.peakLockWaiters, row.waiters);
          await delay(40);
        }
      }
      const monitor = sample();
      const start = performance.now();
      let seconds;
      try {
        await Promise.all(
          Array.from({ length: workers }, async () => {
            while (next++ < n) {
              const t = performance.now();
              const status = await call();
              latencies.push(performance.now() - t);
              statuses[status] = (statuses[status] ?? 0) + 1;
            }
          }),
        );
        seconds = (performance.now() - start) / 1000;
      } finally {
        sampling = false;
        await monitor;
      }
      const final = await resources();
      latencies.sort((a, b) => a - b);
      const pct = (p) => +latencies[Math.ceil(p * n) - 1].toFixed(2);
      console.log(
        JSON.stringify({
          name,
          usage,
          n,
          workers,
          statuses,
          seconds: +seconds.toFixed(3),
          rps: +(n / seconds).toFixed(1),
          p50: pct(0.5),
          p95: pct(0.95),
          p99: pct(0.99),
          rssMB: [initial.rss, final.rss].map((n) => +(n / 1048576).toFixed(1)),
          apiCpuSeconds: +((final.cpu - initial.cpu) / 1e6).toFixed(3),
        }),
      );
      assert.equal(statuses[expected], n);
    }
    const {
      rows: [result],
    } = await sql.query(
      'SELECT "seatsAvailable" AS available FROM "Event" WHERE id=$1',
      [hot.id],
    );
    assert.equal(result.available, hot.available - 766);
    const {
      rows: [{ violations }],
    } = await sql.query(`SELECT count(*) AS violations FROM
      (SELECT e.id FROM "Event" e LEFT JOIN "Booking" b ON b."eventId"=e.id
       GROUP BY e.id HAVING e."seatsAvailable" + COALESCE(sum(b."ticketCount") FILTER (WHERE b.status='CONFIRMED'),0)<>e."totalSeats") v`);
    assert.equal(violations, "0");
    console.log(
      JSON.stringify({ fullDatasetConservationViolations: Number(violations) }),
    );
  } finally {
    if (child) {
      const closed = once(child, "exit");
      child.kill();
      await closed;
    }
    await sql.end();
  }
}

async function seed(sql, userId) {
  await sql.query(`INSERT INTO "Event" (id,"eventCode",name,venue,category,"startsAt","ticketPrice","totalSeats","seatsAvailable","updatedAt","deletedAt")
    SELECT gen_random_uuid(),'PERF-'||i,(CASE WHEN i%9=0 THEN 'Quartet ' ELSE 'Recital ' END)||i,
      'Hall '||(i%40),'Concert',CURRENT_DATE+interval '1 day'*(CASE WHEN i%5=0 THEN -7 ELSE 1+i%365 END),
      12.55,1000,1000,now(),CASE WHEN i%7=0 THEN now() END FROM generate_series(1,5000) i`);
  await sql.query(`INSERT INTO "User" (id,name,email,"passwordHash","updatedAt")
    SELECT gen_random_uuid(),'Seed attendee',i||'@example.test','unused',now() FROM generate_series(1,200) i`);
  await sql.query(`INSERT INTO "Booking" (id,"userId","eventId","eventSnapshot","ticketCount","unitPrice","totalPrice")
    SELECT gen_random_uuid(),u.id,e.id,jsonb_build_object('id',e.id,'eventCode',e."eventCode",'name',e.name,'venue',e.venue,'category',e.category,'startsAt',e."startsAt"),1,12.55,12.55
    FROM (SELECT id,row_number() OVER(ORDER BY email) AS n FROM "User") u CROSS JOIN generate_series(1,32) k
    JOIN "Event" e ON true WHERE e."eventCode"='PERF-'||(((u.n*32+k)%5000)+1)`);
  await sql.query(`UPDATE "Event" e SET "seatsAvailable"=e."totalSeats"-q.n FROM
    (SELECT "eventId",count(*)::int AS n FROM "Booking" GROUP BY "eventId") q WHERE q."eventId"=e.id`);
  for (const table of ["User", "Event", "Booking"])
    await sql.query('VACUUM (ANALYZE) "' + table + '"');
  const {
    rows: [dataset],
  } = await sql.query(
    `SELECT
    (SELECT count(*) FROM "User") AS users,(SELECT count(*) FROM "Event") AS events,
    (SELECT count(*) FROM "Event" WHERE "startsAt">now() AND "deletedAt" IS NULL) AS visible,
    (SELECT count(*) FROM "Booking") AS bookings,
    (SELECT count(DISTINCT "eventId") FROM "Booking" WHERE "userId"=$1) AS owner_events`,
    [userId],
  );
  console.log(JSON.stringify({ dataset }));
}

if (process.argv[2] === "--server") {
  const { startServer } = require("../dist/server");
  const { settings } = require("../dist/config");
  const { listener } = startServer({ ...settings(), PORT: 0 });
  listener.once("listening", () => process.send(listener.address().port));
  process.on("message", () => {
    const cpu = process.cpuUsage();
    process.send({
      rss: process.memoryUsage().rss,
      cpu: cpu.user + cpu.system,
    });
  });
} else
  run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
