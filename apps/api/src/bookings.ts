import { Router } from "express";
import { type Booking, type Event } from "@prisma/client";
import { z } from "zod";
import { type Context, lockEvent, Problem } from "./shared";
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
        totalPrice: event.ticketPrice.times(tickets),
        bookedAt: now,
        eventSnapshot: snapshot(event),
      },
    });
    return present(booking, event.startsAt);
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
  return router;
}
