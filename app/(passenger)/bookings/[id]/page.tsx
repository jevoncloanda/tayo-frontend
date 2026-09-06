"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { bookingsApi } from "@/lib/api/bookings";
import { errorStatus } from "@/lib/api/client";
import { formatDateTime, formatPrice } from "@/lib/format";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { Booking } from "@/types";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-line py-2.5">
      <span className="text-sm text-fg-muted">{label}</span>
      <span className="text-right text-sm font-medium text-fg">{value}</span>
    </div>
  );
}

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = params.id;
  const justBooked = searchParams.get("booked") === "true";

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    let cancelled = false;

    bookingsApi
      .get(bookingId)
      .then((res) => {
        if (!cancelled) setBooking(res);
      })
      .catch((err) => {
        if (cancelled) return;
        if (errorStatus(err) === 401) {
          router.replace(`/login?next=${encodeURIComponent(`/bookings/${bookingId}`)}`);
          return;
        }
        setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId, router]);

  async function handleCancel() {
    setCancelling(true);
    setCancelError("");

    try {
      await bookingsApi.cancel(bookingId);
      setBooking((prev) => (prev ? { ...prev, status: "cancelled" } : prev));
      setConfirming(false);
    } catch (err) {
      const status = errorStatus(err);
      if (status === 401) {
        router.replace(`/login?next=${encodeURIComponent(`/bookings/${bookingId}`)}`);
        return;
      }
      setCancelError(
        status === 422
          ? "The cancellation window for this booking has passed."
          : "Something went wrong. Please try again."
      );
    } finally {
      setCancelling(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-4xl">🎫</p>
        <p className="mt-3 text-lg font-semibold text-fg">Booking not found</p>
        <Link href="/bookings" className="btn-ghost mt-4">
          Back to my bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-safe">
      <Link
        href="/bookings"
        className="inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Back to my bookings
      </Link>

      {loading || !booking ? (
        <SkeletonGroup label="Loading booking" className="card mt-4 space-y-3 p-4">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </SkeletonGroup>
      ) : (
        <>
          {justBooked && (
            <Alert tone="success" className="mt-3">
              🎉 Your seat is booked. Details are below.
            </Alert>
          )}

          <div className="card mt-4 p-4">
            <StatusBadge status={booking.status} />

            <p className="mt-3 text-xl font-bold text-fg">
              {booking.trip?.route?.name ?? "Route"}
            </p>
            <p className="mt-1 text-sm text-fg-muted">
              {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
            </p>

            <div className="mt-4">
              <InfoRow label="Seat" value={booking.seat?.seat_number ?? "—"} />
              <InfoRow
                label="Departure"
                value={booking.trip ? formatDateTime(booking.trip.departure_time) : "—"}
              />
              <InfoRow
                label="Arrival"
                value={booking.trip ? formatDateTime(booking.trip.arrival_time) : "—"}
              />
              <InfoRow
                label="Price"
                value={booking.trip ? formatPrice(booking.trip.price) : "—"}
              />
              <InfoRow label="Booked on" value={formatDateTime(booking.created_at)} />
            </div>
          </div>

          {cancelError && <Alert className="mt-4">{cancelError}</Alert>}

          {booking.status === "pending" && (
            <div className="mt-4">
              {confirming ? (
                <div className="card p-4">
                  <p className="text-sm text-fg">
                    Cancel this booking? Your seat will be released.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="btn-danger"
                    >
                      {cancelling ? "Cancelling…" : "Yes, cancel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(false)}
                      disabled={cancelling}
                      className="btn-ghost"
                    >
                      Keep booking
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCancelError("");
                    setConfirming(true);
                  }}
                  className="btn-danger"
                >
                  Cancel booking
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <Suspense fallback={null}>
      <BookingDetailContent />
    </Suspense>
  );
}
