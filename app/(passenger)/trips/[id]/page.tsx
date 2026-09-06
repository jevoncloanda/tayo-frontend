"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { errorStatus } from "@/lib/api/client";
import { formatDateTime, formatDuration, formatPrice } from "@/lib/format";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { TripDetail } from "@/types";

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tripId = params.id;

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [fromStopId, setFromStopId] = useState("");
  const [toStopId, setToStopId] = useState("");

  useEffect(() => {
    let cancelled = false;

    tripsApi
      .get(tripId)
      .then((res) => {
        if (!cancelled) setTrip(res);
      })
      .catch((err) => {
        if (!cancelled && errorStatus(err) === 404) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId]);

  // The API returns the ordered stops on the trip itself, keyed by the nested
  // `stop` object — there is no route.stops array and no stop_id column.
  const orderedStops = useMemo(
    () => [...(trip?.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order),
    [trip]
  );

  const fromStopOrder = orderedStops.find((s) => s.stop.id === fromStopId)?.stop_order;

  const destinationOptions = useMemo(
    () =>
      fromStopOrder === undefined
        ? []
        : orderedStops.filter((s) => s.stop_order > fromStopOrder),
    [orderedStops, fromStopOrder]
  );

  function handleFromChange(value: string) {
    setFromStopId(value);
    setToStopId("");
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-4xl">🚏</p>
        <p className="mt-3 text-lg font-semibold text-fg">Trip not found</p>
        <Link href="/" className="btn-ghost mt-4">
          Back to search
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-safe">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Back
      </Link>

      {loading || !trip ? (
        <SkeletonGroup label="Loading trip" className="card mt-4 space-y-3 p-4">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/4" />
        </SkeletonGroup>
      ) : (
        <>
          <div className="card mt-4 p-4">
            <p className="text-xl font-bold text-fg">{trip.route.name ?? "Route"}</p>
            <p className="mt-0.5 text-sm text-fg-subtle">{trip.bus.name}</p>

            <div className="mt-4 flex items-center gap-3 text-sm">
              <span className="font-semibold text-fg">
                {formatDateTime(trip.departure_time)}
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
              <span className="text-xs text-fg-subtle">
                {formatDuration(trip.departure_time, trip.arrival_time)}
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
              <span className="font-semibold text-fg">
                {formatDateTime(trip.arrival_time)}
              </span>
            </div>

            <p className="mt-4 border-t border-line pt-3 text-sm text-fg-muted">
              <span className="text-lg font-bold text-brand">{formatPrice(trip.price)}</span>{" "}
              per seat
            </p>
          </div>

          {orderedStops.length === 0 ? (
            <Alert className="mt-4">
              This trip has no stops configured yet, so it can&apos;t be booked.
            </Alert>
          ) : (
            <div className="card mt-4 space-y-4 p-4">
              <div>
                <label htmlFor="from-stop" className="label">
                  Step 1 — Where are you boarding?
                </label>
                <select
                  id="from-stop"
                  value={fromStopId}
                  onChange={(e) => handleFromChange(e.target.value)}
                  className="input"
                >
                  <option value="">Select a stop</option>
                  {/* The last stop cannot be an origin — nothing comes after it. */}
                  {orderedStops.slice(0, -1).map((entry) => (
                    <option key={entry.stop.id} value={entry.stop.id}>
                      {entry.stop_order}. {entry.stop.name}
                      {entry.stop.city ? ` · ${entry.stop.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {fromStopId && (
                <div className="animate-fade-in">
                  <label htmlFor="to-stop" className="label">
                    Step 2 — Where are you getting off?
                  </label>
                  <select
                    id="to-stop"
                    value={toStopId}
                    onChange={(e) => setToStopId(e.target.value)}
                    className="input"
                  >
                    <option value="">Select a stop</option>
                    {destinationOptions.map((entry) => (
                      <option key={entry.stop.id} value={entry.stop.id}>
                        {entry.stop_order}. {entry.stop.name}
                        {entry.stop.city ? ` · ${entry.stop.city}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={!fromStopId || !toStopId}
                onClick={() =>
                  router.push(
                    `/trips/${tripId}/seats?from_stop_id=${fromStopId}&to_stop_id=${toStopId}`
                  )
                }
                className="btn-primary w-full"
              >
                View available seats →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
