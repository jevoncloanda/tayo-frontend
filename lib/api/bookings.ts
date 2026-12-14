import { apiFetch } from "./client";
import type { Booking, CreatedBooking } from "@/types";

export const bookingsApi = {
  create: (
    body: {
      trip_id: string;
      seat_id: string;
      from_stop_id: string;
      to_stop_id: string;
    },
    idempotencyKey: string
  ) =>
    apiFetch<CreatedBooking>("/bookings", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body,
    }),
  list: () => apiFetch<Booking[]>("/bookings"),
  get: (id: string) => apiFetch<Booking>(`/bookings/${id}`),
  cancel: (id: string) => apiFetch<void>(`/bookings/${id}`, { method: "DELETE" }),
};
