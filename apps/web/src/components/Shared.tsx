import { useEffect, useId, useRef, useReducer, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  MapPin,
  X,
  SearchX,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { when, type EventInfo } from "../lib/api";
export function Dialog({
  title,
  children,
  onClose,
  busy = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    titleId = useId();
  useEffect(() => {
    const el = ref.current!,
      previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
  }, []);
  function trapFocus(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab") return;
    const focusable = Array.from(
      ref.current!.querySelectorAll<HTMLElement>(
        'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hasAttribute("disabled"));
    if (focusable.length === 0) return;
    const first = focusable[0],
      last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onKeyDown={trapFocus}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button
          aria-label="Close dialog"
          className="icon-btn"
          disabled={busy}
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function EventDetails({ event }: { event: EventInfo }) {
  return (
    <div className="details">
      <p>
        <CalendarDays />
        <time dateTime={event.startsAt}>{when(event.startsAt)}</time>
      </p>
      <p>
        <MapPin />
        {event.venue}
      </p>
    </div>
  );
}
export function Pager({
  page,
  total,
  size,
  change,
}: {
  page: number;
  total: number;
  size: number;
  change: (n: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages === 1 && page === 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <button
        className="secondary"
        disabled={page <= 1}
        onClick={() => change(page - 1)}
      >
        <ArrowLeft size={15} />
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button
        className="secondary"
        disabled={page >= pages}
        onClick={() => change(page + 1)}
      >
        Next
        <ArrowRight size={15} />
      </button>
    </nav>
  );
}
export function ErrorState({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div className="state">
      <p role="alert" className="error">
        {error.message}
      </p>
      <button className="secondary" onClick={retry}>
        Retry
      </button>
    </div>
  );
}
export function Empty({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children?: ReactNode;
}) {
  return (
    <div className="state">
      <SearchX aria-hidden="true" />
      <h2>{title}</h2>
      <p>{detail}</p>
      {children}
    </div>
  );
}
export function Loading({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className="grid-cards" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <div className="skeleton" key={n} />
        ))}
      </div>
    </div>
  );
}
export function useRefresh() {
  const client = useQueryClient();
  return () =>
    Promise.all(
      ["events", "bookings"].map((key) =>
        client.invalidateQueries({ queryKey: [key] }),
      ),
    );
}
export function useStarted(iso?: string) {
  const [, redraw] = useReducer((version: number) => version + 1, 0);
  const start = iso ? Date.parse(iso) : NaN;
  useEffect(() => {
    let timer: number;
    function schedule() {
      const remaining = start - Date.now();
      if (remaining <= 0) {
        redraw();
        return;
      }
      // Browsers store timeout delays as signed 32-bit milliseconds.
      timer = window.setTimeout(schedule, Math.min(remaining, 2147483647));
    }
    if (Number.isFinite(start)) schedule();
    return () => window.clearTimeout(timer);
  }, [start]);
  return Date.now() >= start;
}
