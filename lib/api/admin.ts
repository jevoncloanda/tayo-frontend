import { apiFetch } from "./client";
import type {
  Stop,
  Bus,
  RouteDetail,
  StopEntry,
  TripSummary,
  Booking,
  BookingStatus,
} from "@/types";

function toQuery(params: Record<string, string | undefined>) {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== ""
  );
  const query = new URLSearchParams(entries).toString();
  return query ? `?${query}` : "";
}

export const adminApi = {
  createStop: (body: { name: string; city: string }) =>
    apiFetch<Stop>("/admin/stops", { method: "POST", body }),

  listRoutes: () => apiFetch<RouteDetail[]>("/admin/routes"),
  createRoute: (body: { name: string }) =>
    apiFetch<RouteDetail>("/admin/routes", { method: "POST", body }),
  addRouteStop: (body: { route_id: string; stop_id: string; stop_order: number }) =>
    apiFetch<StopEntry>("/admin/route-stops", { method: "POST", body }),

  listBuses: () => apiFetch<Bus[]>("/admin/buses"),
  createBus: (body: {
    name: string;
    total_rows: number;
    columns_left: number;
    columns_right: number;
  }) => apiFetch<Bus>("/admin/buses", { method: "POST", body }),
  updateSeat: (id: string, body: { seat_number: string }) =>
    apiFetch<{ id: string; seat_number: string }>(`/admin/seats/${id}`, {
      method: "PATCH",
      body,
    }),

  createTrip: (body: {
    route_id: string;
    bus_id: string;
    departure_time: string;
    arrival_time: string;
    price: number;
    max_cancellation_minutes: number;
  }) => apiFetch<TripSummary>("/admin/trips", { method: "POST", body }),
  updateTrip: (
    id: string,
    body: Partial<{
      departure_time: string;
      arrival_time: string;
      price: number;
      max_cancellation_minutes: number;
    }>
  ) => apiFetch<TripSummary>(`/admin/trips/${id}`, { method: "PATCH", body }),

  listBookings: (params: { status?: string; trip_id?: string } = {}) =>
    apiFetch<Booking[]>(`/admin/bookings${toQuery(params)}`),
  updateBooking: (id: string, body: { status: BookingStatus }) =>
    apiFetch<Booking>(`/admin/bookings/${id}`, { method: "PATCH", body }),
};
