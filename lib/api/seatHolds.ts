import { apiFetch } from "./client";
import type { CreatedBooking, SeatHold } from "@/types";

export const seatHoldsApi = {
  create: (body: { trip_id: string; seat_id: string; from_stop_id: string; to_stop_id: string }) =>
    apiFetch<SeatHold>("/seat-holds", { method: "POST", body }),
  get: (id: string) => apiFetch<SeatHold>(`/seat-holds/${id}`),
  release: (id: string) => apiFetch<void>(`/seat-holds/${id}`, { method: "DELETE" }),
  confirm: (id: string, idempotencyKey: string) =>
    apiFetch<CreatedBooking>(`/seat-holds/${id}/confirm`, {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
    }),
};
