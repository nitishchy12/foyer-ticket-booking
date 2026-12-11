import { useState } from "react";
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
import { blankFilters, useCatalog } from "./catalog";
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
export function Discovery({ token }: { token: string }) {
  const [filters, setFilters] = useState(blankFilters),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<CatalogEvent | null>(null);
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
      <FilterForm
        apply={(next) => {
          setPage(1);
          setFilters(next);
        }}
      />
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
          change={setPage}
        />
      )}
      {selected && (
        <BookingDialog
          token={token}
          event={fresh || selected}
          available={!!fresh}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
