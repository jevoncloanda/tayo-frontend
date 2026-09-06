"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import { PanelHeader } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { TripDetail } from "@/types";

/** RFC 3339 → the `YYYY-MM-DDTHH:mm` that `datetime-local` requires. */
function toLocalInput(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTime() - date.getTimezoneOffset() * 60_000;
  return new Date(offsetMs).toISOString().slice(0, 16);
}

function toIso(local: string) {
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export default function PanelTripEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [departure, setDeparture] = useState("");
  const [arrival, setArrival] = useState("");
  const [price, setPrice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    tripsApi
      .get(id)
      .then((res) => {
        if (cancelled) return;
        setTrip(res);
        setDeparture(toLocalInput(res.departure_time));
        setArrival(toLocalInput(res.arrival_time));
        setPrice(String(res.price));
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
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaved(false);

    const errors: Record<string, string> = {};
    if (!departure) errors.departure_time = "Departure time is required";
    if (!arrival) errors.arrival_time = "Arrival time is required";
    if (departure && arrival && new Date(arrival) <= new Date(departure)) {
      errors.arrival_time = "Arrival must be after departure";
    }
    if (!(Number(price) > 0)) errors.price = "Price must be greater than 0";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      await adminApi.updateTrip(id, {
        departure_time: toIso(departure),
        arrival_time: toIso(arrival),
        price: Number(price),
      });
      setSaved(true);
      router.refresh();
    } catch {
      setFormError("Couldn't save the trip. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl py-12 text-center">
        <p className="text-lg font-semibold text-fg">Trip not found</p>
        <Link href="/panel/trips" className="btn-ghost mt-4">
          Back to trips
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/panel/trips"
        className="inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Back to trips
      </Link>

      {loading || !trip ? (
        <SkeletonGroup label="Loading trip" className="card mt-4 space-y-3 p-4">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </SkeletonGroup>
      ) : (
        <>
          <div className="mt-2">
            <PanelHeader
              title={trip.route.name ?? "Trip"}
              description={`${trip.bus.name} · ${trip.bus.total_seats} seats · currently ${formatPrice(trip.price)}`}
            />
          </div>

          <form onSubmit={handleSubmit} className="card space-y-4 p-4" noValidate>
            {formError && <Alert>{formError}</Alert>}
            {saved && <Alert tone="success">Trip updated.</Alert>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="departure" className="label">
                  Departure
                </label>
                <input
                  id="departure"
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
                <label htmlFor="arrival" className="label">
                  Arrival
                </label>
                <input
                  id="arrival"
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

            <div>
              <label htmlFor="price" className="label">
                Price (IDR)
              </label>
              <input
                id="price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="input max-w-xs"
              />
              {fieldErrors.price && (
                <p className="mt-1.5 text-sm text-red-300">{fieldErrors.price}</p>
              )}
            </div>

            <button type="submit" disabled={isSaving} className="btn-primary">
              {isSaving ? "Saving…" : "Save changes"}
            </button>
          </form>

          <section className="mt-6">
            <h2 className="text-sm font-semibold text-fg">Stops on this route</h2>
            <ol className="card mt-2 divide-y divide-line">
              {trip.stops.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-fg-muted">
                  This route has no stops, so the trip can&apos;t be booked.
                </li>
              ) : (
                [...trip.stops]
                  .sort((a, b) => a.stop_order - b.stop_order)
                  .map((entry) => (
                    <li key={entry.stop.id} className="flex items-center gap-3 px-4 py-2.5">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full
                                   bg-brand/15 text-xs font-bold text-brand"
                      >
                        {entry.stop_order}
                      </span>
                      <span className="text-sm text-fg">{entry.stop.name}</span>
                      {entry.stop.city && (
                        <span className="text-xs text-fg-subtle">{entry.stop.city}</span>
                      )}
                    </li>
                  ))
              )}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
