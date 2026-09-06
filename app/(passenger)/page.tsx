"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { stopsApi } from "@/lib/api/stops";
import { tripsApi } from "@/lib/api/trips";
import { TripCard } from "@/components/trip/TripCard";
import { Alert } from "@/components/ui/Alert";
import { CardSkeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { Stop, TripSummary } from "@/types";

function groupByCity(stops: Stop[]) {
  const groups = new Map<string, Stop[]>();
  for (const stop of stops) {
    const city = stop.city ?? "Other";
    const bucket = groups.get(city);
    if (bucket) bucket.push(stop);
    else groups.set(city, [stop]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function StopSelect({
  id,
  label,
  value,
  onChange,
  stops,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  stops: Stop[];
  disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="input"
      >
        <option value="">Any stop</option>
        {groupByCity(stops).map(([city, cityStops]) => (
          <optgroup key={city} label={city}>
            {cityStops.map((stop) => (
              <option key={stop.id} value={stop.id}>
                {stop.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

export default function TripSearchPage() {
  const router = useRouter();

  const [stops, setStops] = useState<Stop[]>([]);
  const [stopsLoading, setStopsLoading] = useState(true);

  const [fromStopId, setFromStopId] = useState("");
  const [toStopId, setToStopId] = useState("");
  const [date, setDate] = useState("");

  const [trips, setTrips] = useState<TripSummary[]>([]);
  const [tripsLoading, setTripsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([stopsApi.list(), tripsApi.list()])
      .then(([stopList, tripList]) => {
        if (cancelled) return;
        setStops(stopList);
        setTrips(tripList);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn't reach the booking service. Please try again.");
      })
      .finally(() => {
        if (cancelled) return;
        setStopsLoading(false);
        setTripsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const destinationStops = useMemo(
    () => stops.filter((s) => s.id !== fromStopId),
    [stops, fromStopId]
  );

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setTripsLoading(true);
    setHasSearched(true);
    setLoadError("");

    try {
      setTrips(
        await tripsApi.list({
          from_stop_id: fromStopId || undefined,
          to_stop_id: toStopId || undefined,
          date: date || undefined,
        })
      );
    } catch {
      setTrips([]);
      setLoadError("Search failed. Please try again.");
    } finally {
      setTripsLoading(false);
    }
  }

  function handleFromChange(value: string) {
    setFromStopId(value);
    if (value === toStopId) setToStopId("");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-safe">
      <section>
        <h1 className="text-2xl font-bold text-fg">Where are you headed?</h1>
        <p className="mt-1 text-sm text-fg-muted">Search routes and find your next trip.</p>

        <form onSubmit={handleSearch} className="card mt-4 space-y-4 p-4">
          <StopSelect
            id="from-stop"
            label="From"
            value={fromStopId}
            onChange={handleFromChange}
            stops={stops}
            disabled={stopsLoading}
          />

          {fromStopId && (
            <div className="animate-fade-in">
              <StopSelect
                id="to-stop"
                label="To"
                value={toStopId}
                onChange={setToStopId}
                stops={destinationStops}
              />
            </div>
          )}

          <div>
            <label htmlFor="date" className="label">
              Date
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
            />
          </div>

          <button type="submit" className="btn-primary w-full">
            Search trips
          </button>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-fg">
          {hasSearched
            ? `${trips.length} ${trips.length === 1 ? "trip" : "trips"} found`
            : "Upcoming trips"}
        </h2>

        {loadError && <Alert className="mt-4">{loadError}</Alert>}

        <div className="mt-4 space-y-3">
          {tripsLoading ? (
            <SkeletonGroup label="Loading trips" className="space-y-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SkeletonGroup>
          ) : trips.length === 0 ? (
            <div className="card px-4 py-12 text-center">
              <p className="text-4xl">🚌</p>
              <p className="mt-3 text-sm text-fg-muted">
                No trips found. Try a different route or date.
              </p>
            </div>
          ) : (
            trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onClick={() => router.push(`/trips/${trip.id}`)}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
