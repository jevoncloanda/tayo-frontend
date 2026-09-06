import { apiFetch } from "./client";
import type { TripSummary, TripDetail, SeatWithStatus } from "@/types";

function toQuery(params: Record<string, string | undefined>) {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== ""
  );
  const query = new URLSearchParams(entries).toString();
  return query ? `?${query}` : "";
}

export const tripsApi = {
  list: (params: { from_stop_id?: string; to_stop_id?: string; date?: string } = {}) =>
    apiFetch<TripSummary[]>(`/trips${toQuery(params)}`),

  get: (id: string) => apiFetch<TripDetail>(`/trips/${id}`),

  // This endpoint is the one place the backend wraps its payload. Unwrapping it
  // here keeps every caller dealing in plain arrays.
  seats: async (id: string, params: { from_stop_id: string; to_stop_id: string }) => {
    const res = await apiFetch<{ seats: SeatWithStatus[] }>(
      `/trips/${id}/seats${toQuery(params)}`
    );
    return res.seats ?? [];
  },
};
