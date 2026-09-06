"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { bookingsApi } from "@/lib/api/bookings";
import { errorStatus } from "@/lib/api/client";
import { formatPrice } from "@/lib/format";
import { SeatMap } from "@/components/seat-map/SeatMap";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { SeatWithStatus, TripDetail } from "@/types";

function Legend() {
  const items = [
    { label: "Available", className: "border-emerald-500/40 bg-emerald-500/10" },
    { label: "Selected", className: "border-brand bg-brand" },
    { label: "Booked", className: "border-line bg-ink-raised" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-fg-muted">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`h-3.5 w-3.5 rounded border ${item.className}`}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

function TripSeatsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tripId = params.id;
  const fromStopId = searchParams.get("from_stop_id");
  const toStopId = searchParams.get("to_stop_id");

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [seats, setSeats] = useState<SeatWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedSeat, setSelectedSeat] = useState<SeatWithStatus | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    if (!fromStopId || !toStopId) {
      router.replace(`/trips/${tripId}`);
      return;
    }

    let cancelled = false;

    Promise.all([
      tripsApi.get(tripId),
      tripsApi.seats(tripId, { from_stop_id: fromStopId, to_stop_id: toStopId }),
    ])
      .then(([tripRes, seatsRes]) => {
        if (cancelled) return;
        setTrip(tripRes);
        setSeats(seatsRes);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn't load the seat map. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId, fromStopId, toStopId, router]);

  const stopName = useMemo(() => {
    const byId = new Map(trip?.stops?.map((entry) => [entry.stop.id, entry.stop.name]));
    return (id: string | null) => (id ? (byId.get(id) ?? "—") : "—");
  }, [trip]);

  const availableCount = seats.filter((s) => s.status === "available").length;

  async function handleBook() {
    if (!selectedSeat || !trip || !fromStopId || !toStopId) return;
    setBooking(true);
    setBookingError("");

    try {
      const created = await bookingsApi.create({
        trip_id: trip.id,
        seat_id: selectedSeat.id,
        from_stop_id: fromStopId,
        to_stop_id: toStopId,
      });
      router.push(`/bookings/${created.id}?booked=true`);
    } catch (err) {
      const status = errorStatus(err);
      if (status === 409) {
        setBookingError("That seat was just taken. Please pick another.");
        setSeats((prev) =>
          prev.map((s) => (s.id === selectedSeat.id ? { ...s, status: "booked" } : s))
        );
        setSelectedSeat(null);
      } else if (status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      } else {
        setBookingError("Something went wrong. Please try again.");
      }
      setBooking(false);
    }
  }

  if (!fromStopId || !toStopId) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-32">
      <Link
        href={`/trips/${tripId}`}
        className="inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Back
      </Link>

      {loading || !trip ? (
        <SkeletonGroup label="Loading seats" className="mt-4 space-y-2">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="mt-4 h-56 w-full" />
        </SkeletonGroup>
      ) : (
        <>
          <div className="mt-2">
            <p className="text-xl font-bold text-fg">{trip.route.name ?? "Route"}</p>
            <p className="text-sm text-fg-muted">
              {stopName(fromStopId)} → {stopName(toStopId)}
            </p>
            <p className="mt-1 text-sm">
              <span className="font-bold text-brand">{formatPrice(trip.price)}</span>
              <span className="text-fg-subtle"> per seat · {availableCount} available</span>
            </p>
          </div>

          {loadError && <Alert className="mt-4">{loadError}</Alert>}
          {bookingError && <Alert className="mt-4">{bookingError}</Alert>}

          <div className="mt-4">
            <Legend />
          </div>

          <div className="mt-4 overflow-x-auto">
            {seats.length === 0 ? (
              <div className="card px-4 py-12 text-center text-sm text-fg-muted">
                No seats are available for this leg.
              </div>
            ) : (
              <SeatMap
                seats={seats}
                bus={trip.bus}
                selectedSeatId={selectedSeat?.id}
                onSeatSelect={setSelectedSeat}
              />
            )}
          </div>
        </>
      )}

      {selectedSeat && trip && (
        <div
          className="fixed inset-x-0 bottom-0 border-t border-line bg-ink/95 p-4 backdrop-blur"
          style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
            <p className="text-sm text-fg-muted">
              Seat <span className="font-semibold text-fg">{selectedSeat.seat_number}</span> ·{" "}
              <span className="font-bold text-brand">{formatPrice(trip.price)}</span>
            </p>
            <button
              type="button"
              onClick={handleBook}
              disabled={booking}
              className="btn-primary px-6"
            >
              {booking ? "Booking…" : "Book this seat"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TripSeatsPage() {
  return (
    <Suspense fallback={null}>
      <TripSeatsContent />
    </Suspense>
  );
}
