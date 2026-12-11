import { Router } from "express";
import type { Event } from "@prisma/client";
import { z } from "zod";
import { admin, type Context, Problem } from "./shared";

const capacityLimit = 1_000_000_000;
const categories = z.enum([
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Other",
]);
const label = z.string().trim().min(1).max(160);
const money = z
  .union([z.number(), z.string()])
  .transform(String)
  .pipe(
    z
      .string()
      .regex(
        /^\d{1,10}(?:\.\d{1,2})?$/,
        "Use a nonnegative amount with at most two decimal places.",
      ),
  );
const attributes = z.strictObject({
  eventCode: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,40}$/)
    .toUpperCase(),
  name: label,
  venue: label,
  category: categories,
  startsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value)),
  ticketPrice: money,
});
const createBody = attributes.extend({
  seatsAvailable: z.number().int().min(0).max(capacityLimit),
});

function requireFuture(startsAt: Date, now: Date) {
  if (!(startsAt.getTime() > now.getTime())) {
    throw new Problem(
      400,
      "VALIDATION_ERROR",
      "The event must start in the future.",
    );
  }
}

function presentEvent(event: Event) {
  return { ...event, ticketPrice: event.ticketPrice.toFixed(2) };
}

export function eventsRouter(ctx: Context) {
  const router = Router();
  router.post("/", admin, async (req, res) => {
    const data = createBody.parse(req.body);
    requireFuture(data.startsAt, ctx.now());
    const event = await ctx.db.event.create({
      data: { ...data, totalSeats: data.seatsAvailable },
    });
    res.status(201).json(presentEvent(event));
  });
  return router;
}
