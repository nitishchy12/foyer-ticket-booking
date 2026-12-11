CREATE TYPE "Role" AS ENUM ('USER','ADMIN');
CREATE TYPE "Status" AS ENUM ('CONFIRMED','CANCELLED');

CREATE TABLE "User" (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE CHECK (email = lower(btrim(email))),
    "passwordHash" TEXT NOT NULL,
    role "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL
);
CREATE TABLE "Event" (
    id UUID PRIMARY KEY,
    "eventCode" TEXT NOT NULL UNIQUE CHECK ("eventCode" = upper(btrim("eventCode"))),
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Concert','Conference','Sports','Theatre','Other')),
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "ticketPrice" NUMERIC(12,2) NOT NULL CHECK ("ticketPrice" >= 0),
    "totalSeats" INTEGER NOT NULL CHECK ("totalSeats" BETWEEN 0 AND 1000000000),
    "seatsAvailable" INTEGER NOT NULL CHECK ("seatsAvailable" BETWEEN 0 AND "totalSeats"),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3)
);
CREATE INDEX "Event_deletedAt_startsAt_id_idx" ON "Event"("deletedAt","startsAt",id);

CREATE TABLE "Booking" (
    id UUID PRIMARY KEY,
    "userId" UUID NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    "eventId" UUID NOT NULL REFERENCES "Event"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    "eventSnapshot" JSONB NOT NULL,
    "ticketCount" INTEGER NOT NULL CHECK ("ticketCount" > 0),
    "unitPrice" NUMERIC(12,2) NOT NULL CHECK ("unitPrice" >= 0),
    "totalPrice" NUMERIC(21,2) NOT NULL CHECK ("totalPrice" = "unitPrice" * "ticketCount"),
    status "Status" NOT NULL DEFAULT 'CONFIRMED',
    "bookedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" TIMESTAMPTZ(3),
    CHECK ((status = 'CANCELLED') = ("cancelledAt" IS NOT NULL))
);
CREATE INDEX "Booking_userId_bookedAt_id_idx" ON "Booking"("userId","bookedAt",id);
CREATE INDEX "Booking_eventId_idx" ON "Booking"("eventId");
