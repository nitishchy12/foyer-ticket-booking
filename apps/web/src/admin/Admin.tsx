import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Plus, SlidersHorizontal } from "lucide-react";
import {
  Dialog,
  Loading,
  Empty,
  ErrorState,
  Pager,
  useRefresh,
} from "../components/Shared";
import { useCatalog } from "../events/catalog";
import {
  isUncertainOutcome,
  money,
  request,
  when,
  type CatalogEvent,
} from "../lib/api";
import { EventForm } from "./EventForm";
type Action =
  | { kind: "create" }
  | { kind: "edit" | "seats" | "delete"; event: CatalogEvent };
function InventoryDialog({
  event,
  remove,
  close,
  done,
  token,
}: {
  event: CatalogEvent;
  remove: boolean;
  close: () => void;
  done: (message: string) => void;
  token: string;
}) {
  const [seats, setSeats] = useState(""),
    refresh = useRefresh(),
    count = Number(seats);
  const valid = Number.isSafeInteger(count) && count > 0 && count <= 1000000000;
  const changeStarted = useRef(false);
  const change = useMutation({
    mutationFn: () =>
      request(
        "/events/" + event.id + (remove ? "" : "/add-seats"),
        token,
        remove ? "DELETE" : "POST",
        remove ? undefined : { seats: count },
      ),
    onError: async (error) => {
      if (!remove && isUncertainOutcome(error)) {
        await refresh();
        done(
          "Seats may have been added. Check the current capacity before making another change.",
        );
        return;
      }
      changeStarted.current = false;
    },
    onSuccess: async () => {
      await refresh();
      done(remove ? "Event deleted from the catalog." : "Seats added.");
    },
  });
  return (
    <Dialog
      title={remove ? "Delete event?" : "Add seats"}
      onClose={close}
      busy={change.isPending}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if ((!remove && !valid) || changeStarted.current) return;
          changeStarted.current = true;
          change.mutate();
        }}
      >
        <h3>{event.name}</h3>
        {remove ? (
          <p>
            This removes the event from discovery. Existing bookings remain in
            each customer’s history.
          </p>
        ) : (
          <>
            <p>
              Currently available: <strong>{event.seatsAvailable}</strong>
            </p>
            <div className="field">
              <label htmlFor="add-seats">Seats to add</label>
              <input
                id="add-seats"
                type="number"
                min="1"
                max="1000000000"
                step="1"
                required
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
              />
            </div>
          </>
        )}
        {change.error && (
          <p className="error" role="alert">
            {change.error.message}
          </p>
        )}
        <div className="actions">
          <button
            className="secondary"
            type="button"
            disabled={change.isPending}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className={remove ? "danger" : "primary"}
            disabled={change.isPending || (!remove && !valid)}
          >
            {change.isPending
              ? "Saving…"
              : remove
                ? "Delete event"
                : "Add seats"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
export function Admin({ token }: { token: string }) {
  const [page, setPage] = useState(1),
    [action, setAction] = useState<Action | null>(null),
    [notice, setNotice] = useState("");
  const result = useCatalog(token, page);
  function open(next: Action) {
    setNotice("");
    setAction(next);
  }
  function done(message: string) {
    if (
      action?.kind === "delete" &&
      result.data?.items.length === 1 &&
      page > 1
    )
      setPage(page - 1);
    setNotice(message);
    setAction(null);
  }
  return (
    <>
      <header className="page-intro admin-heading">
        <div>
          <p className="eyebrow">
            <SlidersHorizontal size={16} />
            Administration
          </p>
          <h1>Manage events</h1>
          <p className="lead">Publish events and manage ticket inventory.</p>
        </div>
        <button className="primary" onClick={() => open({ kind: "create" })}>
          <Plus size={17} />
          Create event
        </button>
      </header>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {result.isPending ? (
        <Loading label="Loading events" />
      ) : result.isError ? (
        <ErrorState error={result.error} retry={() => void result.refetch()} />
      ) : result.data.items.length ? (
        <div className="manage-list">
          {result.data.items.map((e) => (
            <article className="manage-item" key={e.id}>
              <div>
                <p className="eyebrow">
                  {e.eventCode} · {e.category}
                </p>
                <h3>{e.name}</h3>
                <p className="muted">
                  {when(e.startsAt)} · {e.venue}
                </p>
              </div>
              <div className="inventory">
                <strong>{e.seatsAvailable}</strong>
                <span>available / {e.totalSeats} total</span>
                <span>{money(e.ticketPrice)} per ticket</span>
              </div>
              <div className="manage-actions">
                <button
                  className="secondary"
                  onClick={() => open({ kind: "edit", event: e })}
                >
                  Edit
                </button>
                <button
                  className="secondary"
                  onClick={() => open({ kind: "seats", event: e })}
                >
                  Add seats
                </button>
                <button
                  className="quiet"
                  onClick={() => open({ kind: "delete", event: e })}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="No upcoming events"
          detail="Create an event to open ticket sales."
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
      {action &&
        (action.kind === "edit" || action.kind === "create" ? (
          <EventForm
            event={action.kind === "edit" ? action.event : null}
            token={token}
            close={() => setAction(null)}
            done={done}
          />
        ) : (
          <InventoryDialog
            token={token}
            event={action.event}
            remove={action.kind === "delete"}
            close={() => setAction(null)}
            done={done}
          />
        ))}
    </>
  );
}
