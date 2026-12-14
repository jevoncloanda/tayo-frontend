"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import {
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { IconArrowRight, IconPlus } from "@/components/ui/Icons";
import type { Bus, RouteDetail, TripSummary } from "@/types";

const HEADERS = ["Route", "Coach", "Departure (WIB)", "Duration", "Fare", ""];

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
    Promise.all([tripsApi.list(), adminApi.listRoutes(), adminApi.listBuses()])
      .then(([tripList, routeList, busList]) => {
        setTrips(tripList);
        setRoutes(routeList);
        setBuses(busList);
      })
      .catch(() => setLoadError("Unable to load scheduled trips. Please refresh."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  function closeDrawer() {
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
    if (!routeId) errors.route_id = "Select a route";
    if (!busId) errors.bus_id = "Select a coach";
    if (!departure) errors.departure_time = "Departure time is required";
    if (!arrival) errors.arrival_time = "Arrival time is required";
    if (departure && arrival && new Date(arrival) <= new Date(departure)) {
      errors.arrival_time = "Arrival must be after departure";
    }
    if (!(Number(price) > 0)) errors.price = "Fare must be greater than 0";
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
      closeDrawer();
      setLoading(true);
      load();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "That coach already has an overlapping scheduled trip."
          : "Failed to schedule trip. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  const routesWithoutStops = routes.filter((r) => (r.stops?.length ?? 0) < 2);

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Trips & Operations"
        description="Inspect live cabin occupancy, passenger manifests, and schedule new runs."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary min-h-10">
            <IconPlus className="h-4 w-4" />
            Schedule trip
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : trips.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            No trips scheduled yet. Click &ldquo;Schedule trip&rdquo; to dispatch the first coach.
          </EmptyRow>
        ) : (
          trips.map((trip) => (
            <Row key={trip.id}>
              <Cell>
                <p className="font-semibold text-ink">{trip.route?.name ?? "—"}</p>
              </Cell>
              <Cell muted nowrap>
                <span>{trip.bus?.name ?? "—"}</span>
                {trip.bus && (
                  <span className="ml-2 rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink-caption">
                    {trip.bus.total_seats}s · {trip.bus.columns_left}-{trip.bus.columns_right}
                  </span>
                )}
              </Cell>
              <Cell mono nowrap>
                <span className="font-semibold text-ink">
                  {formatShortDate(trip.departure_time)}
                </span>{" "}
                <span className="text-ink-secondary">
                  {formatTime(trip.departure_time)} → {formatTime(trip.arrival_time)}
                </span>
              </Cell>
              <Cell mono muted nowrap>
                {formatDuration(trip.departure_time, trip.arrival_time)}
              </Cell>
              <Cell mono nowrap>
                <span className="font-semibold text-ink">{formatPrice(trip.price)}</span>
              </Cell>
              <Cell nowrap align="right">
                <Link
                  href={`/panel/trips/${trip.id}`}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-signal hover:text-signal"
                >
                  Inspect cabin
                  <IconArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Cell>
            </Row>
          ))
        )}
      </Table>

      <SlideOverDrawer
        isOpen={isOpen}
        onClose={closeDrawer}
        title="Schedule Trip"
        subtitle="Assign a fleet coach to an active route corridor."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          {routes.length === 0 && (
            <Alert tone="info">
              No routes exist yet.{" "}
              <Link href="/panel/routes" className="font-semibold underline">
                Create a route first
              </Link>
              .
            </Alert>
          )}

          <div>
            <label htmlFor="trip-route" className="label">
              Route corridor
            </label>
            <SearchableSelect
              id="trip-route"
              value={routeId}
              onChange={setRouteId}
              loading={loading}
              placeholder="Select a route"
              searchPlaceholder="Search routes…"
              options={[
                { value: "", label: "Select a route" },
                ...routes.map((route) => ({
                  value: route.id,
                  label: route.name ?? "Unnamed route",
                  subtitle: `${route.stops?.length ?? 0} stops`,
                })),
              ]}
            />
            {fieldErrors.route_id && (
              <p className="mt-1.5 text-xs font-medium text-urgent-dark">{fieldErrors.route_id}</p>
            )}
            {routesWithoutStops.some((r) => r.id === routeId) && (
              <p className="mt-1.5 text-xs font-medium text-hold-dark">
                This route has fewer than 2 stops, so passengers cannot book a segment on it yet.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="trip-bus" className="label">
              Coach assignment
            </label>
            <SearchableSelect
              id="trip-bus"
              value={busId}
              onChange={setBusId}
              loading={loading}
              placeholder="Select a coach"
              searchPlaceholder="Search fleet…"
              options={[
                { value: "", label: "Select a coach" },
                ...buses.map((bus) => ({
                  value: bus.id,
                  label: bus.name,
                  subtitle: `${bus.total_seats} seats · ${bus.columns_left}-${bus.columns_right} layout`,
                })),
              ]}
            />
            {fieldErrors.bus_id && (
              <p className="mt-1.5 text-xs font-medium text-urgent-dark">{fieldErrors.bus_id}</p>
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
                className="input font-mono text-xs"
              />
              {fieldErrors.departure_time && (
                <p className="mt-1.5 text-xs font-medium text-urgent-dark">
                  {fieldErrors.departure_time}
                </p>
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
                className="input font-mono text-xs"
              />
              {fieldErrors.arrival_time && (
                <p className="mt-1.5 text-xs font-medium text-urgent-dark">
                  {fieldErrors.arrival_time}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="trip-price" className="label">
                Fare (IDR)
              </label>
              <input
                id="trip-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="150000"
                className="input font-mono"
              />
              {fieldErrors.price && (
                <p className="mt-1.5 text-xs font-medium text-urgent-dark">{fieldErrors.price}</p>
              )}
            </div>
            <div>
              <label htmlFor="trip-cancel" className="label">
                Cancel cutoff (min)
              </label>
              <input
                id="trip-cancel"
                type="number"
                min={0}
                value={maxCancellation}
                onChange={(e) => setMaxCancellation(e.target.value)}
                className="input font-mono"
              />
              {fieldErrors.max_cancellation_minutes && (
                <p className="mt-1.5 text-xs font-medium text-urgent-dark">
                  {fieldErrors.max_cancellation_minutes}
                </p>
              )}
            </div>
          </div>

          <div className="mt-2 flex gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={closeDrawer} className="btn-ghost flex-1">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || routes.length === 0 || buses.length === 0}
              className="btn-primary flex-1"
            >
              {isSubmitting ? "Scheduling…" : "Schedule trip"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
