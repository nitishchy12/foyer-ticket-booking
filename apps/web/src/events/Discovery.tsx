import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { pendingPurchaseKeys } from "../bookings/purchaseReview";
import { ArrowUpRight, Ticket } from "lucide-react";
import {
  Empty,
  ErrorState,
  EventDetails,
  Loading,
  Pager,
  useStarted,
} from "../components/Shared";
import { money, type CatalogEvent } from "../lib/api";
import { BookingDialog } from "./BookingDialog";
import { FilterForm } from "./Filters";
import { blankFilters, useCatalog, type Filters } from "./catalog";
function EventCard({
  event,
  onBook,
}: {
  event: CatalogEvent;
  onBook: () => void;
}) {
  const started = useStarted(event.startsAt),
    sold = event.seatsAvailable === 0;
  const day = new Date(event.startsAt);
  return (
    <article className="event-card">
      <div className={"poster poster-" + event.category.toLowerCase()}>
        <span className="motif" aria-hidden="true" />
        <span className="category">{event.category}</span>
        <time className="date-tile" dateTime={event.startsAt}>
          <span>{day.toLocaleString("en", { month: "short" })}</span>
          <strong>{day.getDate()}</strong>
        </time>
        <span className="poster-code">{event.eventCode}</span>
      </div>
      <div className="card-body">
        <h3>{event.name}</h3>
        <EventDetails event={event} />
        <div className="availability">
          <span className={sold ? "sold-dot" : "stock-dot"} />
          {sold ? "Sold out" : event.seatsAvailable + " seats available"}
        </div>
      </div>
      <div className="card-footer">
        <div>
          <span className="price-label">Per ticket</span>
          <strong>{money(event.ticketPrice)}</strong>
        </div>
        <button
          className="secondary"
          onClick={onBook}
          disabled={sold || started}
        >
          {started ? "Event started" : sold ? "Sold out" : "Book tickets"}
          <ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  );
}
export function Discovery({
  token,
  userId,
}: {
  token: string;
  userId: string;
}) {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => {
    const restored = { ...blankFilters };
    for (const key of Object.keys(restored) as (keyof Filters)[])
      restored[key] = params.get(key)?.trim() || "";
    return restored;
  }, [params]);
  const requested = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000
      ? requested
      : 1;
  const [selected, setSelected] = useState<CatalogEvent | null>(null);
  function show(next: Filters, nextPage: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(next))
      if (value.trim()) search.set(key, value.trim());
    if (nextPage > 1) search.set("page", String(nextPage));
    setParams(search);
  }
  const result = useCatalog(token, page, filters),
    items = result.data?.items || [],
    filtered = Object.values(filters).some(Boolean);
  const fresh = items.find((x) => x.id === selected?.id);
  return (
    <>
      <section className="page-banner">
        <div>
          <p className="eyebrow">
            <Ticket size={15} />
            Event guide
          </p>
          <h1>Discover events</h1>
          <p className="lead">
            Find your next concert, match or night at the theatre.
          </p>
        </div>
        <div aria-hidden="true" className="banner-art">
          <div className="banner-disc" />
          <div className="banner-ticket">
            <Ticket />
            <div className="barcode" />
          </div>
        </div>
      </section>
      {!selected && pendingPurchaseKeys(userId).length > 0 && (
        <p className="notice" role="status">
          A recent purchase needs checking.{" "}
          <Link to="/bookings">Check my bookings</Link>
        </p>
      )}
      <FilterForm applied={filters} apply={(next) => show(next, 1)} />
      <div className="section-title">
        <h2>{filtered ? "Search results" : "Upcoming events"}</h2>
        {result.data && (
          <span>
            {result.data.total} {result.data.total === 1 ? "event" : "events"}
          </span>
        )}
      </div>
      {result.isPending ? (
        <Loading label="Loading events" />
      ) : result.isError ? (
        <ErrorState error={result.error} retry={() => void result.refetch()} />
      ) : items.length ? (
        <div className="grid-cards">
          {items.map((e) => (
            <EventCard key={e.id} event={e} onBook={() => setSelected(e)} />
          ))}
        </div>
      ) : (
        <Empty
          title={filtered ? "No matching events" : "No upcoming events"}
          detail={
            filtered
              ? "Try another name or a wider date or price range."
              : "New events will appear here when they are announced."
          }
        />
      )}
      {result.data && (
        <Pager
          page={page}
          total={result.data.total}
          size={result.data.pageSize}
          change={(nextPage) => show(filters, nextPage)}
        />
      )}
      {selected && (
        <BookingDialog
          userId={userId}
          token={token}
          event={fresh || selected}
          available={!!fresh}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
