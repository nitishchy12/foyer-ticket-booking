import { useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { categories, request, type CatalogEvent } from "../lib/api";
import { Dialog, useRefresh } from "../components/Shared";
function asLocalDateTime(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}
export function EventForm({
  event,
  token,
  close,
  done,
}: {
  event: CatalogEvent | null;
  token: string;
  close: () => void;
  done: (message: string) => void;
}) {
  const refresh = useRefresh(),
    title = event ? "Edit event" : "Create event";
  const schema = z.object({
    eventCode: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9_-]{1,40}$/,
        "Use 1–40 letters, numbers, hyphens or underscores.",
      ),
    name: z.string().trim().min(1, "Enter an event name.").max(160),
    venue: z.string().trim().min(1, "Enter a venue.").max(160),
    category: z.enum(categories),
    startsAt: z
      .string()
      .refine(
        (v) => Date.parse(v) > Date.now(),
        "Choose a future date and time.",
      ),
    ticketPrice: z
      .string()
      .regex(
        /^\d{1,10}(\.\d{1,2})?$/,
        "Enter a non-negative price with up to two decimal places.",
      ),
    seatsAvailable: event
      ? z.string().optional()
      : z
          .string()
          .regex(/^\d+$/, "Use a non-negative whole number.")
          .refine(
            (v) => Number(v) <= 1000000000,
            "At most 1,000,000,000 seats.",
          ),
  });
  const {
    register,
    handleSubmit,
    formState: { errors, dirtyFields, isDirty },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      eventCode: event?.eventCode || "",
      name: event?.name || "",
      venue: event?.venue || "",
      category: event?.category || "Concert",
      startsAt: event ? asLocalDateTime(event.startsAt) : "",
      ticketPrice: event?.ticketPrice || "",
      seatsAvailable: "",
    },
  });
  const saving = useRef(false);
  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      const { seatsAvailable, ...details } = values;
      const payload = {
        ...details,
        startsAt: new Date(details.startsAt).toISOString(),
      };
      const body = event
        ? Object.fromEntries(
            Object.entries(payload).filter(
              ([key]) => dirtyFields[key as keyof typeof details],
            ),
          )
        : { ...payload, seatsAvailable: Number(seatsAvailable) };
      return request<CatalogEvent>(
        "/events" + (event ? "/" + event.id : ""),
        token,
        event ? "PUT" : "POST",
        body,
      );
    },
    onError: () => {
      saving.current = false;
    },
    onSuccess: async () => {
      await refresh();
      done(event ? "Event updated." : "Event created.");
    },
  });
  const fields = [
    ["eventCode", "Event code", "text"],
    ["name", "Event name", "text"],
    ["venue", "Venue", "text"],
    ["category", "Category", "select"],
    ["startsAt", "Starts at", "datetime-local"],
    ["ticketPrice", "Ticket price", "number"],
    ...(!event ? [["seatsAvailable", "Available seats", "number"]] : []),
  ] as [keyof z.infer<typeof schema>, string, string][];
  return (
    <Dialog title={title} onClose={close} busy={save.isPending}>
      <form
        className="stack"
        noValidate
        onSubmit={handleSubmit((values) => {
          if (saving.current) return;
          saving.current = true;
          save.mutate(values);
        })}
      >
        <div className="form-grid">
          {fields.map(([key, label, type]) => (
            <div className="field" key={key}>
              <label htmlFor={"edit-" + key}>{label}</label>
              {type === "select" ? (
                <select id={"edit-" + key} {...register(key)}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={"edit-" + key}
                  type={type}
                  step={
                    key === "ticketPrice"
                      ? "0.01"
                      : ["seatsAvailable", "startsAt"].includes(key)
                        ? 1
                        : undefined
                  }
                  aria-invalid={!!errors[key]}
                  aria-describedby={errors[key] ? "err-" + key : undefined}
                  {...register(key)}
                />
              )}
              {errors[key] && (
                <small id={"err-" + key}>{errors[key].message}</small>
              )}
            </div>
          ))}
        </div>
        <p className="muted form-note">
          Enter start time in your local timezone. Ticket prices are in INR.
        </p>
        {save.error && (
          <p className="error" role="alert">
            {save.error.message}
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            className="secondary"
            disabled={save.isPending}
            onClick={close}
          >
            Cancel
          </button>
          <button
            className="primary"
            disabled={save.isPending || (!!event && !isDirty)}
          >
            {save.isPending
              ? "Saving…"
              : event
                ? "Save changes"
                : "Create event"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
