const { randomBytes, randomUUID } = require("node:crypto");
const argon2 = require("argon2");
const { db, app, request } = require("./harness.cjs");
const password = () => randomBytes(24).toString("base64url");
function credentials() {
  return {
    name: "Avery",
    email: randomUUID() + "@example.test",
    password: password(),
  };
}
test("register normalizes email, hashes the password and returns only public user data", async () => {
  const data = credentials();
  const { body } = await request(app)
    .post("/api/auth/register")
    .send({ ...data, email: "  " + data.email.toUpperCase() + " " })
    .expect(201);
  const saved = await db.user.findUniqueOrThrow({
    where: { email: data.email },
  });
  expect(body.user).toEqual({
    id: saved.id,
    email: data.email,
    name: data.name,
    role: "USER",
  });
  expect(body.token).toEqual(expect.any(String));
  expect(saved.passwordHash).toMatch(/^\$argon2id\$/);
  expect(await argon2.verify(saved.passwordHash, data.password)).toBe(true);
});
test.each([
  { email: "bad" },
  { password: "short" },
  { name: " " },
  { role: "ADMIN" },
  { password: null },
])("reject invalid or privileged registration %j", async (change) => {
  await request(app)
    .post("/api/auth/register")
    .send({ ...credentials(), ...change })
    .expect(400);
});
test("duplicate registrations share one normalized identity", async () => {
  const data = credentials();
  await request(app).post("/api/auth/register").send(data).expect(201);
  const result = await request(app)
    .post("/api/auth/register")
    .send({ ...data, email: data.email.toUpperCase() })
    .expect(409);
  expect(result.body.error.code).toBe("DUPLICATE_EMAIL");
});
test("valid credentials restore the public session; wrong credentials have a uniform error", async () => {
  const data = credentials();
  const saved = await request(app)
    .post("/api/auth/register")
    .send(data)
    .expect(201);
  const result = await request(app)
    .post("/api/auth/login")
    .send({ email: data.email.toUpperCase(), password: data.password })
    .expect(200);
  expect(result.body.user).toEqual(saved.body.user);
  expect(result.body.token).toEqual(expect.any(String));
  for (const email of [data.email, randomUUID() + "@example.test"]) {
    const denied = await request(app)
      .post("/api/auth/login")
      .send({ email, password: password() })
      .expect(401);
    expect(denied.body.error.code).toBe("INVALID_CREDENTIALS");
  }
});
test("protected API verifies signature, expiry, claims and current account", async () => {
  const { makeUser, token, ctx } = require("./harness.cjs");
  const jwt = require("jsonwebtoken");
  const user = await makeUser();
  const valid = {
    issuer: "turnstile",
    audience: "turnstile-web",
    subject: user.id,
    expiresIn: 3600,
  };
  const sign = (changes = {}, secret = ctx.jwtSecret) =>
    jwt.sign({}, secret, { ...valid, ...changes });
  for (const value of [
    "",
    "invalid",
    sign({}, password()),
    sign({ expiresIn: -1 }),
    sign({ issuer: "another" }),
    sign({ audience: "another" }),
    sign({ algorithm: "HS384" }),
    sign({ subject: randomUUID() }),
  ]) {
    const response = await request(app)
      .get("/api/events")
      .set("Authorization", "Bearer " + value)
      .expect(401);
    expect(["AUTHENTICATION_REQUIRED", "SESSION_EXPIRED"]).toContain(
      response.body.error.code,
    );
  }
  const userResponse = await request(app)
    .post("/api/events")
    .set("Authorization", "Bearer " + token(user))
    .send({})
    .expect(403);
  expect(userResponse.body.error.code).toBe("FORBIDDEN");
});
