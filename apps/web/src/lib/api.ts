import { z } from "zod";
export const categories = [
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Other",
] as const;
export type Category = (typeof categories)[number];
export interface EventInfo {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
}
export interface CatalogEvent extends EventInfo {
  ticketPrice: string;
  totalSeats: number;
  seatsAvailable: number;
}
export interface EventPage {
  items: CatalogEvent[];
  total: number;
  page: number;
  pageSize: number;
}
export interface Booking {
  id: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  bookedAt: string;
  cancelledAt: string | null;
  status: "CONFIRMED" | "CANCELLED";
  event: EventInfo;
  eventStartsAt: string;
}
export const sessionSchema = z.object({
  token: z.string().min(1),
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.enum(["USER", "ADMIN"]),
  }),
});
export type Session = z.infer<typeof sessionSchema>;
const storageKey = "foyer.session";
export function readSession(): Session | null {
  try {
    return sessionSchema.parse(
      JSON.parse(sessionStorage.getItem(storageKey) || "null"),
    );
  } catch {
    return null;
  }
}
export function saveSession(session: Session | null) {
  if (session) sessionStorage.setItem(storageKey, JSON.stringify(session));
  else sessionStorage.removeItem(storageKey);
}
export class RequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
export function isUncertainOutcome(error: unknown) {
  return (
    !(error instanceof RequestError) ||
    error.status >= 500 ||
    error.status === 408
  );
}
export async function request<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api" + path, {
      method,
      signal: AbortSignal.timeout(30_000),
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Could not connect. Check your connection and try again.");
  }
  if (!res.ok) {
    if (res.status === 401 && token && token === readSession()?.token)
      window.dispatchEvent(new Event("foyer:expired"));
    const payload = await res.json().catch(() => null);
    throw new RequestError(
      res.status,
      payload?.error?.message || "Request failed. Please try again.",
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}
export const money = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(String(value) as `${number}`);
export function estimate(price: string, count: number) {
  const [rupees, paise = ""] = price.split(".");
  const minor =
    (BigInt(rupees) * 100n + BigInt(paise.padEnd(2, "0"))) * BigInt(count);
  return (
    (minor / 100n).toString() + "." + (minor % 100n).toString().padStart(2, "0")
  );
}
export const when = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
