import { Router } from "express";
import { Prisma, type Event } from "@prisma/client";
import { z } from "zod";
import { admin, type Context, lockEvent, Problem } from "./shared";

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
const updateBody = attributes
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Supply at least one change.",
  );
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

const bound = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
function dateBound(value: string, endOfDay: boolean) {
  if (value.length !== 10) return new Date(value);
  return new Date(value + (endOfDay ? "T23:59:59.999Z" : "T00:00:00.000Z"));
}

function positiveInteger(max: number) {
  return z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().max(max));
}

const filters = z
  .strictObject({
    name: label.optional(),
    venue: label.optional(),
    category: z
      .string()
      .trim()
      .transform((value) =>
        categories.options.find((c) => c.toLowerCase() === value.toLowerCase()),
      )
      .pipe(categories)
      .optional(),
    startDate: bound
      .transform((value) => dateBound(value, false))
      .pipe(z.date())
      .optional(),
    endDate: bound
      .transform((value) => dateBound(value, true))
      .pipe(z.date())
      .optional(),
    minPrice: money.optional(),
    maxPrice: money.optional(),
    page: positiveInteger(1_000_000).default(1),
    pageSize: positiveInteger(100).default(12),
  })
  .refine((f) => !(f.startDate && f.endDate && f.startDate > f.endDate), {
    path: ["endDate"],
    message: "The end date must be on or after the start date.",
  })
  .refine(
    (f) =>
      !(
        f.minPrice &&
        f.maxPrice &&
        new Prisma.Decimal(f.minPrice).gt(f.maxPrice)
      ),
    {
      path: ["maxPrice"],
      message: "The maximum price must be at least the minimum price.",
    },
  );

function literalContains(value?: string): Prisma.StringFilter | undefined {
  // Prisma uses ILIKE: escape pattern metacharacters so searches are literal.
  if (!value) return undefined;
  return {
    contains: value.replace(/[\\_%]/g, (match) => "\\" + match),
    mode: "insensitive",
  };
}

export function eventsRouter(ctx: Context) {
  const router = Router();
  router.get(["/", "/search"], async (req, res) => {
    const f = filters.parse(req.query);
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      startsAt: { gt: ctx.now(), gte: f.startDate, lte: f.endDate },
      name: literalContains(f.name),
      venue: literalContains(f.venue),
      category: f.category,
      ticketPrice: { gte: f.minPrice, lte: f.maxPrice },
    };
    const [rows, total] = await ctx.db.$transaction(
      [
        ctx.db.event.findMany({
          where,
          orderBy: [{ startsAt: "asc" }, { id: "asc" }],
          skip: (f.page - 1) * f.pageSize,
          take: f.pageSize,
        }),
        ctx.db.event.count({ where }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    res.json({
      items: rows.map(presentEvent),
      total,
      page: f.page,
      pageSize: f.pageSize,
    });
  });
  router.post("/", admin, async (req, res) => {
    const data = createBody.parse(req.body);
    requireFuture(data.startsAt, ctx.now());
    const event = await ctx.db.event.create({
      data: { ...data, totalSeats: data.seatsAvailable },
    });
    res.status(201).json(presentEvent(event));
  });
  router.put("/:id", admin, async (req, res) => {
    const data = updateBody.parse(req.body);
    const event = await ctx.db.$transaction(async (tx) => {
      const row = await lockEvent(tx, req.params.id);
      if (row.deletedAt)
        throw new Problem(404, "EVENT_NOT_FOUND", "Event not found.");
      if (data.startsAt) requireFuture(data.startsAt, ctx.now());
      return tx.event.update({ where: { id: row.id }, data });
    });
    res.json(presentEvent(event));
  });
  router.delete("/:id", admin, async (req, res) => {
    await ctx.db.$transaction(async (tx) => {
      const row = await lockEvent(tx, req.params.id);
      if (row.deletedAt)
        throw new Problem(404, "EVENT_NOT_FOUND", "Event not found.");
      await tx.event.update({
        where: { id: row.id },
        data: { deletedAt: ctx.now() },
      });
    });
    res.sendStatus(204);
  });
  router.post("/:id/add-seats", admin, async (req, res) => {
    const { seats } = z
      .strictObject({ seats: z.number().int().positive().max(capacityLimit) })
      .parse(req.body);
    const event = await ctx.db.$transaction(async (tx) => {
      const row = await lockEvent(tx, req.params.id);
      if (row.deletedAt)
        throw new Problem(404, "EVENT_NOT_FOUND", "Event not found.");
      if (row.totalSeats + seats > capacityLimit)
        throw new Problem(
          409,
          "CAPACITY_LIMIT_EXCEEDED",
          "This addition would exceed the event capacity limit.",
        );
      return tx.event.update({
        where: { id: row.id },
        data: {
          seatsAvailable: { increment: seats },
          totalSeats: { increment: seats },
        },
      });
    });
    res.json(presentEvent(event));
  });
  return router;
}
