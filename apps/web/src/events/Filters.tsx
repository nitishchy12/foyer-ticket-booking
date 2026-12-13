import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { categories } from "../lib/api";
import { blankFilters, type Filters } from "./catalog";
export function FilterForm({
  applied,
  apply,
}: {
  applied: Filters;
  apply: (filters: Filters) => void;
}) {
  const [draft, setDraft] = useState<{
    source: Filters;
    values: Filters;
  } | null>(null);
  const filters = draft?.source === applied ? draft.values : applied;
  const [open, setOpen] = useState(() =>
      Object.entries(applied).some(([key, value]) => key !== "name" && value),
    ),
    [error, setError] = useState("");
  function field(key: keyof Filters) {
    return {
      value: filters[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setDraft({
          source: applied,
          values: { ...filters, [key]: e.target.value },
        }),
    };
  }
  return (
    <form
      className="filter-panel"
      aria-label="Search events"
      onSubmit={(e) => {
        e.preventDefault();
        if (filters.endDate && filters.startDate > filters.endDate) {
          setError("End date must be on or after start date.");
          return;
        }
        if (
          filters.minPrice &&
          filters.maxPrice &&
          Number(filters.minPrice) > Number(filters.maxPrice)
        ) {
          setError("Max price must be at least min price.");
          return;
        }
        setError("");
        setDraft(null);
        apply(filters);
      }}
    >
      <div className="filter-bar">
        <div className="search-input">
          <Search size={18} />
          <input
            aria-label="Event name"
            placeholder="Search by event name"
            {...field("name")}
          />
        </div>
        <button
          className="secondary"
          type="button"
          aria-controls="event-filters"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal size={16} />
          Filters
        </button>
        <button className="primary">Apply filters</button>
      </div>
      <div id="event-filters" hidden={!open}>
        <div className="filter-fields">
          <div className="field">
            <label htmlFor="venue-filter">Venue</label>
            <input id="venue-filter" {...field("venue")} />
          </div>
          <div className="field">
            <label htmlFor="category-filter">Category</label>
            <select id="category-filter" {...field("category")}>
              <option value="">All categories</option>
              {categories.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          {(["startDate", "endDate", "minPrice", "maxPrice"] as const).map(
            (key, i) => (
              <div className="field" key={key}>
                <label htmlFor={key}>
                  {["Start date", "End date", "Min price", "Max price"][i]}
                </label>
                <input
                  id={key}
                  type={i < 2 ? "date" : "number"}
                  min={i < 2 ? undefined : "0"}
                  step={i < 2 ? undefined : ".01"}
                  {...field(key)}
                />
              </div>
            ),
          )}
        </div>
        <p className="filter-hint">
          Date filters use UTC calendar days. Prices are in INR.
        </p>
      </div>
      {Object.values(filters).some(Boolean) && (
        <button
          className="quiet clear-filters"
          type="button"
          onClick={() => {
            setError("");
            setDraft(null);
            apply(blankFilters);
          }}
        >
          Clear all filters
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </form>
  );
}
