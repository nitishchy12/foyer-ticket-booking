import { Prisma } from "@prisma/client";
import { Router } from "express";
import { type Booking, type Event } from "@prisma/client";
import { z } from "zod";
import { type Context, lockEvent, Problem } from "./shared";
// The product of NUMERIC(12,2) and a ten-digit quantity needs up to 22 significant digits.
const PriceDecimal = Prisma.Decimal.clone({ precision: 32 });
function snapshot({ id, eventCode, name, venue, category, startsAt }: Event) {
  return {
    id,
    eventCode,
    name,
    venue,
    category,
    startsAt: startsAt.toISOString(),
  };
}
function present(
  { unitPrice, totalPrice, eventSnapshot, ...booking }: Booking,
  eventStartsAt: Date,
) {
  return {
    ...booking,
    unitPrice: unitPrice.toFixed(2),
    totalPrice: totalPrice.toFixed(2),
    event: eventSnapshot,
    eventStartsAt,
  };
}
function requireUpcoming(event: Event, now: Date) {
  if (event.startsAt <= now)
    throw new Problem(
      409,
      "EVENT_ALREADY_STARTED",
      "This event has already started.",
    );
}
async function purchase(
  ctx: Context,
  userId: string,
  eventId: string,
  tickets: number,
) {
  return ctx.db.$transaction(async (tx) => {
    const event = await lockEvent(tx, eventId);
    if (event.deletedAt)
      throw new Problem(404, "EVENT_NOT_FOUND", "Event not found.");
    const now = ctx.now();
    requireUpcoming(event, now);
    if (event.seatsAvailable < tickets)
      throw new Problem(
        409,
        "INSUFFICIENT_SEATS",
        "There are not enough seats available.",
      );
    await tx.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { decrement: tickets } },
    });
    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        ticketCount: tickets,
        unitPrice: event.ticketPrice,
        totalPrice: new PriceDecimal(event.ticketPrice)
          .times(tickets)
          .toFixed(2),
        bookedAt: now,
        eventSnapshot: snapshot(event),
      },
    });
    return present(booking, event.startsAt);
  });
}
async function cancel(ctx: Context, userId: string, bookingId: string) {
  return ctx.db.$transaction(async (tx) => {
    const where = { id: bookingId };
    const missing = new Problem(404, "BOOKING_NOT_FOUND", "Booking not found.");
    const reference = await tx.booking.findUnique({
      where,
      select: { eventId: true },
    });
    if (!reference) throw missing;
    // All writers for a booking acquire its immutable parent event first.
    const event = await lockEvent(tx, reference.eventId);
    const booking = await tx.booking.findUnique({ where });
    if (!booking) throw missing;
    if (booking.userId !== userId)
      throw new Problem(
        403,
        "FORBIDDEN",
        "This booking belongs to another account.",
      );
    if (booking.status === "CANCELLED")
      throw new Problem(
        409,
        "BOOKING_ALREADY_CANCELLED",
        "This booking has already been cancelled.",
      );
    const now = ctx.now();
    requireUpcoming(event, now);
    const cancelled = await tx.booking.update({
      where,
      data: { status: "CANCELLED", cancelledAt: now },
    });
    await tx.event.update({
      where: { id: event.id },
      data: { seatsAvailable: { increment: booking.ticketCount } },
    });
    return present(cancelled, event.startsAt);
  });
}
export function bookingsRouter(ctx: Context) {
  const router = Router();
  router.post("/events/:id/book", async (req, res) => {
    const { tickets } = z
      .strictObject({ tickets: z.number().int().min(1).max(1_000_000_000) })
      .parse(req.body);
    res
      .status(201)
      .json(await purchase(ctx, res.locals.user.id, req.params.id, tickets));
  });
  router.get("/bookings/me", async (_req, res) => {
    const rows = await ctx.db.booking.findMany({
      where: { userId: res.locals.user.id },
      include: { event: { select: { startsAt: true } } },
      orderBy: [{ bookedAt: "desc" }, { id: "desc" }],
    });
    res.json(rows.map(({ event, ...row }) => present(row, event.startsAt)));
  });
  router.post("/bookings/:id/cancel", async (req, res) => {
    // An unsupported media type leaves the stream unread. Empty requests are valid
    // even when the client uses chunked framing and omits Content-Length.
    if (req.body === undefined) {
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        if (chunk.length)
          throw new Problem(
            400,
            "VALIDATION_ERROR",
            "Send a JSON request body.",
          );
      }
    }
    z.strictObject({}).parse(req.body ?? {});
    res.json(
      await cancel(ctx, res.locals.user.id, z.uuid().parse(req.params.id)),
    );
  });
  return router;
}
