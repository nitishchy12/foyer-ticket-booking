import { useQuery } from "@tanstack/react-query";
import { request, type EventPage } from "../lib/api";
export const blankFilters = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};
export type Filters = typeof blankFilters;
export function useCatalog(
  token: string,
  page: number,
  filters: Filters = blankFilters,
) {
  const params = new URLSearchParams({ page: String(page), pageSize: "9" });
  const entries = Object.entries(filters).filter(([, v]) => Boolean(v.trim()));
  for (const [key, value] of entries) params.set(key, value.trim());
  const path =
    "/events" + (entries.length ? "/search" : "") + "?" + params.toString();
  return useQuery({
    queryKey: ["events", path],
    queryFn: () => request<EventPage>(path, token),
  });
}
