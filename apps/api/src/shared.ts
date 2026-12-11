import { Prisma, type PrismaClient } from "@prisma/client";
import type { RequestHandler } from "express";
import { z } from "zod";
export type Context = { db: PrismaClient; now: () => Date; jwtSecret: string };
export class Problem extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
export const admin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== "ADMIN")
    throw new Problem(403, "FORBIDDEN", "Administrator access is required.");
  next();
};
export async function lockEvent(tx: Prisma.TransactionClient, id: string) {
  z.uuid().parse(id);
  const locked = await tx.$queryRaw<
    { id: string }[]
  >`SELECT id FROM "Event" WHERE id = ${id}::uuid FOR UPDATE`;
  if (!locked.length)
    throw new Problem(404, "EVENT_NOT_FOUND", "Event not found.");
  return tx.event.findUniqueOrThrow({ where: { id } });
}
