import { createApp } from "./app";
import { database, settings } from "./config";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import swagger from "swagger-ui-express";
import { parse } from "yaml";
import express from "express";
const env = settings();
const db = database(env.DATABASE_URL);
const server = express();
server.disable("x-powered-by");
const spec = readFileSync(
  process.env.OPENAPI_FILE ?? resolve("../../docs/openapi.yaml"),
  "utf8",
);
server.get("/openapi.yaml", (_req, res) =>
  res.type("application/yaml").send(spec),
);
server.use("/docs", swagger.serve, swagger.setup(parse(spec)));
server.use(
  createApp(
    { db, now: () => new Date(), jwtSecret: env.JWT_SECRET },
    env.WEB_ORIGIN,
    env.TRUST_PROXY_HOPS,
  ),
);
const listener = server.listen(env.PORT);
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  listener.close(async () => {
    await db.$disconnect();
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
