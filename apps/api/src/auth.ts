import { randomBytes } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { Router, type RequestHandler } from "express";
import { z } from "zod";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { type Context, Problem } from "./shared";
import type { User } from "@prisma/client";
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));
export const passwordSchema = z.string().min(12).max(128);
export const nameSchema = z.string().trim().min(1).max(100);
export const hashPassword = (password: string) =>
  argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
function session({ id, name, email, role }: User, secret: string) {
  return {
    user: { id, name, email, role },
    token: jwt.sign({}, secret, {
      algorithm: "HS256",
      issuer: "turnstile",
      audience: "turnstile-web",
      subject: id,
      expiresIn: "1h",
    }),
  };
}
export function authRouter(ctx: Context) {
  const router = Router();
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 50,
      standardHeaders: "draft-7",
      legacyHeaders: false,
      handler: (_req, _res, next) =>
        next(
          new Problem(
            429,
            "RATE_LIMITED",
            "Too many attempts. Try again later.",
          ),
        ),
    }),
  );

  router.post("/register", async (req, res) => {
    const { name, email, password } = z
      .strictObject({
        name: nameSchema,
        email: emailSchema,
        password: passwordSchema,
      })
      .parse(req.body);
    const user = await ctx.db.user.create({
      data: { name, email, passwordHash: await hashPassword(password) },
    });
    res.status(201).json(session(user, ctx.jwtSecret));
  });
  router.post("/login", async (req, res) => {
    const { email, password } = z
      .strictObject({
        email: emailSchema,
        password: z.string().min(1).max(128),
      })
      .parse(req.body);
    const user = await ctx.db.user.findUnique({ where: { email } });
    const ok = await argon2.verify(
      user?.passwordHash ?? (await dummyHash),
      password,
    );
    if (!user || !ok)
      throw new Problem(
        401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect.",
      );
    res.json(session(user, ctx.jwtSecret));
  });
  return router;
}

const dummyHash = hashPassword(randomBytes(32).toString("hex"));
export function authenticate(ctx: Context): RequestHandler {
  return async (req, res, next) => {
    const bearer = req.get("authorization")?.match(/^Bearer ([^ ]+)$/i)?.[1];
    const denied = new Problem(
      401,
      "AUTHENTICATION_REQUIRED",
      "Sign in to continue.",
    );
    if (!bearer) throw denied;
    let id: string;
    try {
      const claims = jwt.verify(bearer, ctx.jwtSecret, {
        algorithms: ["HS256"],
        issuer: "turnstile",
        audience: "turnstile-web",
      });
      if (typeof claims === "string" || typeof claims.exp !== "number")
        throw denied;
      id = z.uuid().parse(claims.sub);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError)
        throw new Problem(
          401,
          "SESSION_EXPIRED",
          "Your session expired. Sign in again.",
        );
      throw denied;
    }
    const user = await ctx.db.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!user) throw denied;
    res.locals.user = user;
    next();
  };
}
