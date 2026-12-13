const { createApp } = require("../dist/app");
const { app, request, ctx } = require("./harness.cjs");
const { settings } = require("../dist/config");
test("health and readiness expose a request ID and check the real database", async () => {
  const health = await request(app).get("/health").expect(200);
  expect(health.body).toEqual({ status: "ok" });
  expect(health.headers["x-request-id"]).toMatch(/^[a-f0-9-]{36}$/);
  expect(health.headers["x-content-type-options"]).toBe("nosniff");
  const ready = await request(app).get("/ready").expect(200);
  expect(ready.body.status).toBe("ready");
});
test("connectivity errors use a retryable public response", async () => {
  const disconnected = createApp({
    ...ctx,
    db: {
      $queryRaw: async () => {
        throw Object.assign(Error("sensitive detail"), {
          code: "ECONNREFUSED",
        });
      },
    },
  });
  const response = await request(disconnected).get("/ready").expect(503);
  expect(response.body.error).toEqual({
    code: "SERVICE_UNAVAILABLE",
    message: "Service temporarily unavailable. Try again.",
  });
});
test("oversized bodies and malformed JSON return validation errors", async () => {
  for (const content of ["{", '"' + "a".repeat(17000) + '"']) {
    const res = await request(app)
      .post("/api/auth/login")
      .type("json")
      .send(content)
      .expect(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  }
});
test("limits are per client through the explicitly configured ingress", async () => {
  const proxied = createApp(ctx, "http://localhost:5173", 1);
  for (let i = 0; i < 50; i++)
    await request(proxied)
      .post("/api/auth/login")
      .set("X-Forwarded-For", "192.0.2.1")
      .send({})
      .expect(400);
  const limited = await request(proxied)
    .post("/api/auth/login")
    .set("X-Forwarded-For", "192.0.2.1")
    .send({})
    .expect(429);
  expect(limited.body.error.code).toBe("RATE_LIMITED");
  await request(proxied)
    .post("/api/auth/login")
    .set("X-Forwarded-For", "192.0.2.2")
    .send({})
    .expect(400);
  expect(app.get("trust proxy")).toBe(false);
});
test("proxy setting defaults to direct connection and accepts exactly one hop", () => {
  const old = process.env.TRUST_PROXY_HOPS;
  try {
    delete process.env.TRUST_PROXY_HOPS;
    expect(settings().TRUST_PROXY_HOPS).toBe(0);
    process.env.TRUST_PROXY_HOPS = "1";
    expect(settings().TRUST_PROXY_HOPS).toBe(1);
    process.env.TRUST_PROXY_HOPS = "2";
    expect(() => settings()).toThrow();
  } finally {
    if (old === undefined) delete process.env.TRUST_PROXY_HOPS;
    else process.env.TRUST_PROXY_HOPS = old;
  }
});
test("production entrypoint serves OpenAPI and closes the listening socket and pool", async () => {
  const { startServer } = require("../dist/server");
  const live = startServer({ ...settings(), PORT: 0 });
  try {
    await request(live.listener)
      .get("/docs/")
      .expect(200)
      .expect(/Swagger UI/);
    await request(live.listener)
      .get("/openapi.yaml")
      .expect(200)
      .expect(/\/api\/events/);
    await request(live.listener).get("/ready").expect(200);
  } finally {
    await Promise.all([live.close(), live.close()]);
  }
  expect(live.listener.listening).toBe(false);
});
test("custom Prisma schema selects the same PostgreSQL search path used by row locks", async () => {
  const { database } = require("../dist/config");
  const url = new URL(settings().DATABASE_URL);
  url.searchParams.set("schema", "event_lock_scope");
  url.searchParams.delete("options");
  const scoped = database(url.href);
  try {
    const rows = await scoped.$queryRawUnsafe("SHOW search_path");
    expect(rows[0].search_path).toBe("event_lock_scope");
  } finally {
    await scoped.$disconnect();
  }
});

test("a refused PostgreSQL connection makes readiness return the documented 503", async () => {
  const net = require("node:net");
  const { database } = require("../dist/config");
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  const db = database(
    `postgresql://audit@127.0.0.1:${port}/event_test?connect_timeout=2`,
  );
  try {
    const reply = await request(createApp({ ...ctx, db }))
      .get("/ready")
      .expect(503);
    expect(reply.body).toEqual({
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Service temporarily unavailable. Try again.",
      },
    });
  } finally {
    await db.$disconnect();
  }
});

test("malformed URL identifiers and unsupported request encodings are client errors", async () => {
  const { makeUser, token } = require("./harness.cjs");
  const user = await makeUser("ADMIN");
  const path = await request(app)
    .delete("/api/events/%")
    .set("Authorization", "Bearer " + token(user));
  const charset = await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json; charset=iso-8859-1")
    .send("{}");
  const encoding = await request(app)
    .post("/api/auth/login")
    .set("Content-Encoding", "unsupported")
    .type("json")
    .send("{}");
  for (const response of [path, charset, encoding]) {
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  }
});

test("readiness remains unavailable while PostgreSQL restarts and closes connections", async () => {
  // The pg adapter returned this cause when the database restarted after a successful probe.
  let online = false;
  const restarting = createApp({
    ...ctx,
    db: {
      $queryRaw: async () => {
        if (online) return [{ value: 1 }];
        throw Object.assign(new Error("connection closed during startup"), {
          code: "P2010",
          meta: { driverAdapterError: { cause: { kind: "ConnectionClosed" } } },
        });
      },
    },
  });
  const reply = await request(restarting).get("/ready").expect(503);
  expect(reply.body.error.code).toBe("SERVICE_UNAVAILABLE");
  online = true;
  await request(restarting).get("/ready").expect(200, { status: "ready" });
});
