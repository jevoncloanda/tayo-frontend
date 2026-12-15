// Shared types mirroring the Go backend responses. Field names and nesting here
// follow what the handlers actually serialise, not the DB models — the two
// differ (the API returns nested `route`/`bus`/`stop` objects, not *_id columns).

export interface User {
  id: string;
  name: string | null;
  email: string;
  role: "user" | "admin";
  created_at: string;
}

export interface Stop {
  id: string;
  name: string;
  city?: string;
  created_at: string;
}

// The trimmed stop object nested inside trip, route and booking payloads.
export interface StopInfo {
  id: string;
  name: string;
  city?: string;
}

export interface RouteInfo {
  id: string;
  name: string | null;
}

export interface BusInfo {
  id: string;
  name: string;
  total_seats: number;
  columns_left: number;
  columns_right: number;
}

// One ordered stop on a route. Returned inside GET /trips/:id and
// GET /admin/routes — note it carries `stop`, not a `stop_id` column.
export interface StopEntry {
  stop_order: number;
  stop: StopInfo;
}

// GET /trips
export interface TripSummary {
  id: string;
  route: RouteInfo;
  bus: BusInfo;
  departure_time: string;
  arrival_time: string;
  price: number;
  from_stop?: StopInfo;
  to_stop?: StopInfo;
}

// GET /trips/:id — adds the ordered stop list used to pick a boarding pair.
export interface TripDetail {
  id: string;
  route: RouteInfo;
  bus: BusInfo;
  departure_time: string;
  arrival_time: string;
  price: number;
  stops: StopEntry[];
}

export interface Bus {
  id: string;
  name: string;
  total_seats: number;
  columns_left: number;
  columns_right: number;
  created_at: string;
}

// GET /admin/routes
export interface RouteDetail {
  id: string;
  name: string | null;
  created_at: string;
  stops: StopEntry[];
}

export type SeatStatus = "available" | "booked";

export interface SeatHold {
  id: string;
  user_id: string;
  trip_id: string;
  seat_id: string;
  from_stop_id: string;
  to_stop_id: string;
  status: "active" | "expired" | "released" | "confirmed";
  booking_id?: string;
  created_at: string;
  expires_at: string;
  server_time: string;
}

// GET /trips/:id/seats — the only endpoint that wraps its payload ({ seats }).
// lib/api/trips.ts unwraps it so callers always receive the array.
export interface SeatWithStatus {
  id: string;
  seat_number: string;
  seat_row: string | null;
  seat_column: number | null;
  status: SeatStatus;
}

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "transferred";

export type ResaleListingStatus = "open" | "sold" | "cancelled" | "expired";

export interface BookingResaleInfo {
  listing_id?: string;
  status?: ResaleListingStatus;
  asking_price?: number;
  listed_at?: string;
  sold_at?: string;
  cancelled_at?: string;
  acquired_from_listing_id?: string;
}

export interface BookingUser {
  id: string;
  name: string | null;
  email: string;
}

export interface BookingTrip {
  id: string;
  route: RouteInfo;
  departure_time: string;
  arrival_time: string;
  price: number;
}

export interface BookingSeat {
  id: string;
  seat_number: string;
}

// GET /bookings and GET /bookings/:id. `user` is added only by the admin
// endpoints (GET /admin/bookings).
export interface Booking {
  id: string;
  trip: BookingTrip;
  seat: BookingSeat;
  from_stop: StopInfo;
  to_stop: StopInfo;
  status: BookingStatus;
  created_at: string;
  resale?: BookingResaleInfo | null;
  user?: BookingUser;
}

// POST /bookings, POST /seat-holds/:id/confirm, and POST /resale-listings/:id/claim
// return the raw DB row instead of the enriched detail above, so only the id is
// dependable — the caller redirects to the detail page.
export interface CreatedBooking {
  id: string;
  status: BookingStatus;
  created_at: string;
}

// POST /resale-listings and DELETE /resale-listings/:id
export interface ResaleListing {
  id: string;
  booking_id: string;
  seller_user_id: string;
  trip_id: string;
  seat_id: string;
  origin_stop_id: string;
  destination_stop_id: string;
  asking_price: number;
  status: ResaleListingStatus;
  buyer_user_id?: string;
  buyer_booking_id?: string;
  created_at: string;
  updated_at: string;
  sold_at?: string;
  cancelled_at?: string;
}

export interface ResaleSeatInfo {
  id: string;
  seat_number: string;
  seat_row?: string | null;
  seat_column?: number | null;
}

// GET /resale-listings, GET /resale-listings/:id, and GET /resale-listings/me
export interface ResaleListingDetail {
  id: string;
  status: ResaleListingStatus;
  asking_price: number;
  trip: BookingTrip;
  bus: BusInfo;
  seat: ResaleSeatInfo;
  origin_stop: StopInfo;
  destination_stop: StopInfo;
  booking_id?: string;
  buyer_booking_id?: string;
  created_at: string;
  updated_at: string;
  sold_at?: string;
  cancelled_at?: string;
}
