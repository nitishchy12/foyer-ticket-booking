-- PostgreSQL numeric treats NaN as equal to itself and greater than finite values.
-- The existing exact-product check also protects totalPrice once unitPrice is finite.
BEGIN;
ALTER TABLE "Event"
    ADD CONSTRAINT "Event_ticketPrice_finite" CHECK ("ticketPrice" <> 'NaN'::numeric);
ALTER TABLE "Booking"
    ADD CONSTRAINT "Booking_unitPrice_finite" CHECK ("unitPrice" <> 'NaN'::numeric);
COMMIT;
