import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Check, Minus, Plus, Ticket } from "lucide-react";
import {
  Dialog,
  EventDetails,
  useRefresh,
  useStarted,
} from "../components/Shared";
import {
  estimate,
  money,
  request,
  type Booking,
  type CatalogEvent,
} from "../lib/api";
export function BookingDialog({
  event,
  token,
  onClose,
  available,
}: {
  event: CatalogEvent;
  token: string;
  onClose: () => void;
  available: boolean;
}) {
  const [quantity, setQuantity] = useState("1"),
    count = Number(quantity),
    refresh = useRefresh(),
    started = useStarted(event.startsAt);
  // Two submit events can occur before React renders the disabled button.
  const purchaseStarted = useRef(false);
  const mutation = useMutation({
    mutationFn: () =>
      request<Booking>("/events/" + event.id + "/book", token, "POST", {
        tickets: count,
      }),
    onError: () => {
      purchaseStarted.current = false;
    },
    onSettled: refresh,
  });
  const valid =
    Number.isSafeInteger(count) &&
    count >= 1 &&
    count <= event.seatsAvailable &&
    available &&
    !started;
  return (
    <Dialog
      title={mutation.data ? "Booking confirmed" : "Book tickets"}
      busy={mutation.isPending}
      onClose={onClose}
    >
      {mutation.data ? (
        <div className="stack">
          <div className="success-icon">
            <Check />
          </div>
          <h3>{mutation.data.event.name}</h3>
          <dl className="receipt">
            <dt>Booking reference</dt>
            <dd>{mutation.data.id}</dd>
            <dt>Booking total</dt>
            <dd>{money(mutation.data.totalPrice)}</dd>
          </dl>
          <Link className="primary link-btn" to="/bookings" onClick={onClose}>
            View my bookings
          </Link>
        </div>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid || mutation.isPending || purchaseStarted.current) return;
            purchaseStarted.current = true;
            mutation.mutate();
          }}
        >
          <h3>{event.name}</h3>
          <EventDetails event={event} />
          <div className="price-row">
            <span>Price per ticket</span>
            <strong>{money(event.ticketPrice)}</strong>
          </div>
          <div>
            <label className="field-title" htmlFor="ticket-qty">
              Ticket quantity
            </label>
            <div className="stepper">
              <button
                className="secondary"
                type="button"
                aria-label="Decrease quantity"
                disabled={count <= 1 || mutation.isPending}
                onClick={() => setQuantity(String(Math.max(1, count - 1)))}
              >
                <Minus />
              </button>
              <input
                className="quantity-input"
                id="ticket-qty"
                type="number"
                min="1"
                max={event.seatsAvailable}
                value={quantity}
                disabled={mutation.isPending}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <button
                className="secondary"
                type="button"
                aria-label="Increase quantity"
                disabled={count >= event.seatsAvailable || mutation.isPending}
                onClick={() => setQuantity(String(count + 1))}
              >
                <Plus />
              </button>
              <span>{available ? event.seatsAvailable : 0} available</span>
            </div>
          </div>
          <div className="price-row estimated">
            <span>Estimated total</span>
            <strong>
              {valid ? money(estimate(event.ticketPrice, count)) : "—"}
            </strong>
          </div>
          {mutation.error && (
            <p role="alert" className="error">
              {mutation.error.message}
            </p>
          )}
          {!available && (
            <p className="notice">This event is no longer available.</p>
          )}
          <button
            className="primary full"
            disabled={!valid || mutation.isPending}
          >
            <Ticket size={17} />
            {mutation.isPending ? "Booking…" : "Confirm booking"}
          </button>
        </form>
      )}
    </Dialog>
  );
}
