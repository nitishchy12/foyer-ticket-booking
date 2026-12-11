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
