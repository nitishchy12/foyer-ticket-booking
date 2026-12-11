import { Router } from "express";
import { z } from "zod";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { type Context } from "./shared";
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
  return router;
}
