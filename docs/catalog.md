# Catalog contract

## Event attributes

Create an event through `POST /api/events` with an administrator bearer token. The server normalizes codes before writing them to the database. All routes require a bearer token. Monetary amounts are INR.

| Field | Request |
| --- | --- |
| eventCode | 1–40 ASCII letters, digits, hyphens or underscores, trimmed and stored uppercase |
| name, venue | Each 1–160 characters after trimming whitespace |
| category | Concert, Conference, Sports, Theatre or Other |
| startsAt | Future ISO 8601 instant with UTC designator or numeric offset |
| ticketPrice | Nonnegative decimal number or string. At most ten integer digits and two fractional digits |
| seatsAvailable | Integer from 0 to 1,000,000,000. Sets both initial capacity and availability |

The response includes a generated UUID and returns the price as a two-decimal string. Codes remain reserved after deletion. A conflicting code returns HTTP 409 and `DUPLICATE_EVENT_CODE`.

## Discovery

Both `GET /api/events` and `GET /api/events/search` return `{items, total, page, pageSize}`. Only visible events starting strictly after the current instant qualify. A sold-out event stays in the catalog. The server orders entries by start time and then ID. Paging starts at 1 and page sizes range from 1 to 100.

| Search parameter | Semantics |
| --- | --- |
| name, venue | Case-insensitive literal substring |
| category | Case-insensitive category match |
| startDate, endDate | ISO date or ISO instant with explicit offset |
| minPrice, maxPrice | Inclusive decimal bounds on the event's current ticket price |
| page, pageSize | Positive whole-number query parameters |

Independent filters combine with AND. For a date without a time, the start bound is inclusive at UTC midnight and the end bound includes the entire UTC day. An explicit instant is inclusive at both ends. Inverted ranges return HTTP 400 with `VALIDATION_ERROR`. A valid query with zero matches returns an empty array and a total of zero.

## Administrator changes

`PUT /api/events/:id` accepts one or more of eventCode, name, venue, category, startsAt or ticketPrice. Inventory fields are excluded. A code can be reused by the event that owns it. A new start time must lie in the future.

`POST /api/events/:id/add-seats` accepts `{"seats": 50}`. Additional seats increase capacity and availability by the same positive whole number. Total capacity cannot exceed 1,000,000,000. Cancellations can therefore return every outstanding ticket without overflowing the inventory column.

`DELETE /api/events/:id` sets the deletion timestamp and returns 204. Archived events disappear from discovery and reject new purchases and administrative changes. Existing bookings retain their purchase-time description and price. The owner can cancel a confirmed booking up to the event's current start time, including after deletion.
