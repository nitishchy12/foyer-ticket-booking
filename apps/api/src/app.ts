import { bookingsRouter } from "./bookings";
import { eventsRouter } from "./events";
import { authRouter, authenticate } from "./auth";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import cors from "cors";
import { randomUUID } from "node:crypto";
import pino from "pino";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { type Context, Problem } from "./shared";
const log = pino({
  level: process.env.NODE_ENV === "test" ? "silent" : "info",
});
export function createApp(
  ctx: Context,
  origin = "http://localhost:5173",
  trustedHops = 0,
) {
  const app = express();
  if (trustedHops === 1) app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const id = randomUUID(),
      start = performance.now();
    res.setHeader("X-Request-ID", id);
    res.on("finish", () =>
      log.info({
        requestId: id,
        method: req.method,
        route: req.route?.path ?? "unmatched",
        status: res.statusCode,
        ms: Math.round(performance.now() - start),
        errorCode: res.locals.errorCode,
      }),
    );
    next();
  });
  app.use(
    helmet(),
    cors({ origin, allowedHeaders: ["Authorization", "Content-Type"] }),
    express.json({ limit: "16kb" }),
  );
  app.get("/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/ready", async (_req, res) => {
    try {
      await ctx.db.$queryRaw`SELECT 1`;
    } catch {
      throw new Problem(
        503,
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable. Try again.",
      );
    }
    res.json({ status: "ready" });
  });
  app.use("/api/auth", authRouter(ctx));
  app.use("/api", authenticate(ctx));
  app.use("/api/events", eventsRouter(ctx));
  app.use("/api", bookingsRouter(ctx));
  app.use((_req, _res, next) =>
    next(new Problem(404, "NOT_FOUND", "Route not found.")),
  );
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    let problem = new Problem(
      500,
      "INTERNAL_ERROR",
      "The request could not be completed.",
    );
    if (err instanceof Problem) problem = err;
    else if (err instanceof z.ZodError)
      problem = new Problem(
        400,
        "VALIDATION_ERROR",
        err.issues
          .map((i) => [i.path.join("."), i.message].filter(Boolean).join(" — "))
          .join(". "),
      );
    else if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      const email = err.meta?.modelName === "User";
      problem = new Problem(
        409,
        email ? "DUPLICATE_EMAIL" : "DUPLICATE_EVENT_CODE",
        email
          ? "This email is already registered."
          : "This event code is already in use.",
      );
    } else if (err instanceof URIError && "status" in err && err.status === 400)
      problem = new Problem(
        400,
        "VALIDATION_ERROR",
        "The URL contains an invalid identifier.",
      );
    else if (["charset.unsupported", "encoding.unsupported"].includes(err.type))
      problem = new Problem(
        400,
        "VALIDATION_ERROR",
        "Use a supported encoding for the JSON request.",
      );
    else if (
      err.type === "entity.parse.failed" ||
      err.type === "entity.too.large"
    )
      problem = new Problem(
        400,
        "VALIDATION_ERROR",
        "Provide a valid JSON body up to 16 KiB.",
      );
    else if (
      ["P1001", "P1002", "P2024", "P2028", "P2034", "ECONNREFUSED"].includes(
        err.code,
      ) ||
      (err.code === "P2010" &&
        err.meta?.driverAdapterError?.cause?.kind === "DatabaseNotReachable") ||
      err instanceof Prisma.PrismaClientInitializationError
    )
      problem = new Problem(
        503,
        "SERVICE_UNAVAILABLE",
        "Service temporarily unavailable. Try again.",
      );
    res.locals.errorCode = problem.code;
    res
      .status(problem.status)
      .json({ error: { code: problem.code, message: problem.message } });
  };
  app.use(errors);
  return app;
}
