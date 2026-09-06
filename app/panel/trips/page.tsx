"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatDateTime, formatDuration, formatPrice } from "@/lib/format";
import { AdminModal } from "@/components/panel/AdminModal";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import type { Bus, RouteDetail, TripSummary } from "@/types";

const HEADERS = ["Route", "Bus", "Departure", "Duration", "Price", ""];

/** `datetime-local` yields a zoneless string; the API expects RFC 3339. */
function toIso(local: string) {
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export default function PanelTripsPage() {
  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [routes, setRoutes] = useState<RouteDetail[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [routeId, setRouteId] = useState("");
  const [busId, setBusId] = useState("");
  const [departure, setDeparture] = useState("");
  const [arrival, setArrival] = useState("");
  const [price, setPrice] = useState("");
  const [maxCancellation, setMaxCancellation] = useState("60");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = () => {
    // The create form needs routes and buses to offer as options, so the page
    // pulls all three lists rather than making the admin paste raw UUIDs.
    Promise.all([tripsApi.list(), adminApi.listRoutes(), adminApi.listBuses()])
      .then(([tripList, routeList, busList]) => {
        setTrips(tripList);
        setRoutes(routeList);
        setBuses(busList);
      })
      .catch(() => setLoadError("Couldn't load trips. Please refresh."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  function closeModal() {
    setIsOpen(false);
    setRouteId("");
    setBusId("");
    setDeparture("");
    setArrival("");
    setPrice("");
    setMaxCancellation("60");
    setFieldErrors({});
    setFormError("");
    setIsSubmitting(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const errors: Record<string, string> = {};
    if (!routeId) errors.route_id = "Pick a route";
    if (!busId) errors.bus_id = "Pick a bus";
    if (!departure) errors.departure_time = "Departure time is required";
    if (!arrival) errors.arrival_time = "Arrival time is required";
    if (departure && arrival && new Date(arrival) <= new Date(departure)) {
      errors.arrival_time = "Arrival must be after departure";
    }
    if (!(Number(price) > 0)) errors.price = "Price must be greater than 0";
    if (!(Number(maxCancellation) >= 0)) {
      errors.max_cancellation_minutes = "Must be 0 or more";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await adminApi.createTrip({
        route_id: routeId,
        bus_id: busId,
        departure_time: toIso(departure),
        arrival_time: toIso(arrival),
        price: Number(price),
        max_cancellation_minutes: Number(maxCancellation),
      });
      closeModal();
      setLoading(true);
      load();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "That bus already has a trip overlapping this time."
          : "Failed to create trip. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  const routesWithoutStops = routes.filter((r) => (r.stops?.length ?? 0) < 2);

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Trips"
        description="A scheduled run of one bus along one route."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary">
            + Create trip
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : trips.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>No trips scheduled yet.</EmptyRow>
        ) : (
          trips.map((trip) => (
            <Row key={trip.id}>
              <Cell>{trip.route?.name ?? "—"}</Cell>
              <Cell muted>{trip.bus?.name ?? "—"}</Cell>
              <Cell muted nowrap>
                {formatDateTime(trip.departure_time)}
              </Cell>
              <Cell muted nowrap>
                {formatDuration(trip.departure_time, trip.arrival_time)}
              </Cell>
              <Cell nowrap>{formatPrice(trip.price)}</Cell>
              <Cell nowrap>
                <Link
                  href={`/panel/trips/${trip.id}`}
                  className="font-medium text-brand hover:text-brand-hover"
                >
                  Edit →
                </Link>
              </Cell>
            </Row>
          ))
        )}
      </Table>

      <AdminModal isOpen={isOpen} onClose={closeModal} title="Create trip">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          {routes.length === 0 && (
            <Alert tone="info">
              No routes exist yet.{" "}
              <Link href="/panel/routes" className="underline">
                Create one first
              </Link>
              .
            </Alert>
          )}

          <div>
            <label htmlFor="trip-route" className="label">
              Route
            </label>
            <select
              id="trip-route"
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="input"
            >
              <option value="">Select a route</option>
              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.name ?? "Unnamed"} ({route.stops?.length ?? 0} stops)
                </option>
              ))}
            </select>
            {fieldErrors.route_id && (
              <p className="mt-1.5 text-sm text-red-300">{fieldErrors.route_id}</p>
            )}
            {routesWithoutStops.some((r) => r.id === routeId) && (
              <p className="mt-1.5 text-xs text-amber-300">
                This route has fewer than 2 stops, so nobody can book a leg on it yet.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="trip-bus" className="label">
              Bus
            </label>
            <select
              id="trip-bus"
              value={busId}
              onChange={(e) => setBusId(e.target.value)}
              className="input"
            >
              <option value="">Select a bus</option>
              {buses.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.name} ({bus.total_seats} seats)
                </option>
              ))}
            </select>
            {fieldErrors.bus_id && (
              <p className="mt-1.5 text-sm text-red-300">{fieldErrors.bus_id}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trip-departure" className="label">
                Departure
              </label>
              <input
                id="trip-departure"
                type="datetime-local"
                value={departure}
                onChange={(e) => setDeparture(e.target.value)}
                className="input"
              />
              {fieldErrors.departure_time && (
                <p className="mt-1.5 text-sm text-red-300">{fieldErrors.departure_time}</p>
              )}
            </div>
            <div>
              <label htmlFor="trip-arrival" className="label">
                Arrival
              </label>
              <input
                id="trip-arrival"
                type="datetime-local"
                value={arrival}
                onChange={(e) => setArrival(e.target.value)}
                className="input"
              />
              {fieldErrors.arrival_time && (
                <p className="mt-1.5 text-sm text-red-300">{fieldErrors.arrival_time}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trip-price" className="label">
                Price (IDR)
              </label>
              <input
                id="trip-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150000"
                className="input"
              />
              {fieldErrors.price && (
                <p className="mt-1.5 text-sm text-red-300">{fieldErrors.price}</p>
              )}
            </div>
            <div>
              <label htmlFor="trip-cancel" className="label">
                Cancellation window (min)
              </label>
              <input
                id="trip-cancel"
                type="number"
                min={0}
                value={maxCancellation}
                onChange={(e) => setMaxCancellation(e.target.value)}
                className="input"
              />
              {fieldErrors.max_cancellation_minutes && (
                <p className="mt-1.5 text-sm text-red-300">
                  {fieldErrors.max_cancellation_minutes}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || routes.length === 0 || buses.length === 0}
            className="btn-primary w-full"
          >
            {isSubmitting ? "Creating…" : "Create trip"}
          </button>
        </form>
      </AdminModal>
    </div>
  );
}
