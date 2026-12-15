import { apiFetch } from "./client";
import type { CreatedBooking, ResaleListing, ResaleListingDetail } from "@/types";

export interface ResaleListFilters {
  trip_id?: string;
  origin_stop_id?: string;
  destination_stop_id?: string;
  /** YYYY-MM-DD */
  date?: string;
}

function toQuery(params: ResaleListFilters) {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1] !== ""
  );
  const query = new URLSearchParams(entries).toString();
  return query ? `?${query}` : "";
}

export const resaleApi = {
  /** Public list of active open resale listings for upcoming trips. */
  list: (filters: ResaleListFilters = {}) =>
    apiFetch<ResaleListingDetail[]>(`/resale-listings${toQuery(filters)}`),

  /** Authenticated seller's listing history (includes booking_id & buyer_booking_id). */
  listMine: () => apiFetch<ResaleListingDetail[]>("/resale-listings/me"),

  /** Public detail for a single listing. */
  get: (id: string) => apiFetch<ResaleListingDetail>(`/resale-listings/${id}`),

  /** List an owned, confirmed, upcoming booking at face value. */
  create: (bookingId: string) =>
    apiFetch<ResaleListing>("/resale-listings", {
      method: "POST",
      body: { booking_id: bookingId },
    }),

  /** Withdraw an open resale listing and keep the seat. */
  cancel: (listingId: string) =>
    apiFetch<ResaleListing>(`/resale-listings/${listingId}`, {
      method: "DELETE",
    }),

  /** Atomically claim an open resale listing with a client-generated Idempotency-Key. */
  claim: (listingId: string, idempotencyKey: string) =>
    apiFetch<CreatedBooking>(`/resale-listings/${listingId}/claim`, {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
    }),
};
