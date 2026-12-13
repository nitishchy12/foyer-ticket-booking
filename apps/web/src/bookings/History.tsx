import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Ticket } from "lucide-react";
import {
  Dialog,
  EventDetails,
  Empty,
  Loading,
  ErrorState,
  useRefresh,
  useStarted,
} from "../components/Shared";
import { money, request, when, type Booking } from "../lib/api";
import { pendingPurchaseKeys } from "./purchaseReview";
function Reservation({
  booking,
  onCancel,
}: {
  booking: Booking;
  onCancel: () => void;
}) {
  const started = useStarted(booking.eventStartsAt),
    cancelled = booking.status === "CANCELLED";
  return (
    <article className="history-card">
      <div className="history-top">
        <span className="category">{booking.event.category}</span>
        <span
          className={"status-pill " + (cancelled ? "cancelled" : "confirmed")}
        >
          {cancelled ? "Cancelled" : "Confirmed"}
        </span>
      </div>
      <h3>{booking.event.name}</h3>
      <EventDetails event={booking.event} />
      <dl className="receipt">
        <dt>Reference</dt>
        <dd>{booking.id}</dd>
        <dt>Booked</dt>
        <dd>{when(booking.bookedAt)}</dd>
        <dt>Tickets</dt>
        <dd>
          {booking.ticketCount} × {money(booking.unitPrice)}
        </dd>
        <dt>Historical total</dt>
        <dd>{money(booking.totalPrice)}</dd>
        {booking.cancelledAt && (
          <>
            <dt>Cancelled at</dt>
            <dd>{when(booking.cancelledAt)}</dd>
          </>
        )}
      </dl>
      <div className="history-foot">
        {started && !cancelled && <small>Event started</small>}
        <button
          className="secondary"
          disabled={cancelled || started}
          onClick={onCancel}
        >
          Cancel booking
        </button>
      </div>
    </article>
  );
}
export function History({ token, userId }: { token: string; userId: string }) {
  const [target, setTarget] = useState<Booking | null>(null),
    [notice, setNotice] = useState(""),
    refresh = useRefresh();
  const result = useQuery({
    queryKey: ["bookings"],
    queryFn: () => request<Booking[]>("/bookings/me", token),
  });
  useEffect(() => {
    if (result.isSuccess)
      for (const key of pendingPurchaseKeys(userId))
        sessionStorage.removeItem(key);
  }, [result.isSuccess, userId]);
  const current = result.data?.find((b) => b.id === target?.id);
  const started = useStarted(current?.eventStartsAt);
  const eligible = current?.status === "CONFIRMED" && !started;
  const cancelling = useRef(false);
  const cancel = useMutation({
    mutationFn: (id: string) =>
      request<Booking>("/bookings/" + id + "/cancel", token, "POST"),
    onSuccess: async () => {
      await refresh();
      setTarget(null);
      setNotice(
        "Booking cancelled. Your tickets have been returned to the event.",
      );
    },
    onSettled: () => {
      cancelling.current = false;
    },
    onError: () => refresh(),
  });
  return (
    <>
      <header className="page-intro">
        <p className="eyebrow">
          <Ticket size={16} />
          Ticket desk
        </p>
        <h1>My bookings</h1>
        <p className="lead">
          Your reservations, receipts and cancellation history.
        </p>
      </header>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {result.isPending ? (
        <Loading label="Loading bookings" />
      ) : result.isError ? (
        <ErrorState error={result.error} retry={() => void result.refetch()} />
      ) : result.data.length ? (
        <div className="history-grid">
          {result.data.map((b) => (
            <Reservation
              key={b.id}
              booking={b}
              onCancel={() => {
                cancel.reset();
                setNotice("");
                setTarget(b);
              }}
            />
          ))}
        </div>
      ) : (
        <Empty
          title="No bookings yet"
          detail="Your first reservation will appear here."
        >
          <Link className="primary link-btn" to="/events">
            Discover events
          </Link>
        </Empty>
      )}
      {target && (
        <Dialog
          title="Cancel booking?"
          busy={cancel.isPending}
          onClose={() => setTarget(null)}
        >
          <div className="stack">
            <h3>{target.event.name}</h3>
            <p>
              Return {target.ticketCount}{" "}
              {target.ticketCount === 1 ? "ticket" : "tickets"} to the available
              inventory? This cancellation is final.
            </p>
            {!eligible && !cancel.isPending && (
              <p className="notice">
                This booking is no longer eligible for cancellation.
              </p>
            )}
            {cancel.error && (
              <p className="error" role="alert">
                {cancel.error.message}
              </p>
            )}
            <div className="actions">
              <button
                className="secondary"
                disabled={cancel.isPending}
                onClick={() => setTarget(null)}
              >
                Keep booking
              </button>
              <button
                className="danger"
                disabled={cancel.isPending || !eligible}
                onClick={() => {
                  if (cancelling.current) return;
                  cancelling.current = true;
                  cancel.mutate(target.id);
                }}
              >
                {cancel.isPending ? "Cancelling…" : "Confirm cancellation"}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
