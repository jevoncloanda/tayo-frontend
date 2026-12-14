"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { bookingsApi } from "@/lib/api/bookings";
import { errorStatus } from "@/lib/api/client";
import {
  deriveStationCode,
  formatBookingCode,
  formatDateTime,
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TicketCard, TicketPerforation } from "@/components/ui/TicketCard";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import {
  IconArrowLeft,
  IconArrowRight,
  IconPrinter,
  IconTicket,
} from "@/components/ui/Icons";
import type { Booking } from "@/types";

/** Deterministic SVG barcode derived from booking UUID for crisp boarding pass printing. */
function BoardingBarcode({ code }: { code: string }) {
  const bars = useMemo(() => {
    const clean = code.replace(/[^a-zA-Z0-9]/g, "");
    const result: { x: number; w: number }[] = [];
    let x = 0;
    for (let i = 0; i < 48; i++) {
      const charCode = clean.charCodeAt(i % clean.length) + i * 7;
      const w = (charCode % 3) + 1;
      const gap = ((charCode >> 1) % 2) + 1.5;
      if (i % 2 === 0 || charCode % 5 !== 0) {
        result.push({ x, w });
      }
      x += w + gap;
    }
    return { items: result, totalWidth: Math.max(120, x) };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} 44`}
      className="h-11 w-full max-w-[260px] text-ink"
      role="img"
      aria-label={`Boarding pass barcode ${formatBookingCode(code)}`}
    >
      {bars.items.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={0} width={bar.w} height={44} fill="currentColor" />
      ))}
    </svg>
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
      <div className="mx-auto max-w-md px-4 py-16">
        <TicketCard className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
            <IconTicket className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-ink">Boarding pass not found</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            We could not locate this ticket under your account.
          </p>
          <Link href="/bookings" className="btn-ghost mt-5 w-full">
            <IconArrowLeft className="h-4 w-4" />
            Back to My Tickets
          </Link>
        </TicketCard>
      </div>
    );
  }

  const fromCode = deriveStationCode(booking?.from_stop?.name, booking?.from_stop?.city);
  const toCode = deriveStationCode(booking?.to_stop?.name, booking?.to_stop?.city);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-safe sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/bookings"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
        >
          <IconArrowLeft className="h-4 w-4" />
          Back to My Tickets
        </Link>

        {booking && (
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-ghost min-h-10 px-3.5 py-2 text-xs"
          >
            <IconPrinter className="h-4 w-4" />
            Print / Save Pass
          </button>
        )}
      </div>

      {loading || !booking ? (
        <SkeletonGroup label="Loading boarding pass" className="mt-4">
          <TicketCard className="space-y-4 p-6">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
          </TicketCard>
        </SkeletonGroup>
      ) : (
        <>
          {justBooked && booking.status !== "cancelled" && (
            <Alert tone="success" className="no-print mt-4">
              Your seat is reserved and your digital boarding pass is ready below.
            </Alert>
          )}

          {/* Digital Boarding Pass */}
          <TicketCard className="print-boarding-pass mt-4">
            {/* Top Pass Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/70 px-6 py-4 rounded-t-2xl">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded bg-signal font-mono text-[10px] font-bold text-white">
                  TY
                </span>
                <span className="font-mono text-xs font-bold tracking-[0.08em] text-ink">
                  BOARDING PASS
                </span>
                <span aria-hidden="true" className="text-line-strong">
                  ·
                </span>
                <span className="font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                  {formatBookingCode(booking.id)}
                </span>
              </div>
              <StatusBadge status={booking.status} />
            </div>

            {/* Bold Origin -> Destination Header */}
            <div className="px-6 py-6">
              <p className="text-sm font-semibold text-ink-secondary">
                {booking.trip?.route?.name ?? "Intercity Route"}
              </p>

              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-3xl font-extrabold leading-none tracking-tight text-ink sm:text-4xl">
                    {fromCode}
                  </p>
                  <p className="mt-1.5 truncate text-sm font-semibold text-ink">
                    {booking.from_stop?.name ?? "—"}
                  </p>
                  {booking.from_stop?.city && (
                    <p className="truncate text-xs text-ink-caption">
                      {booking.from_stop.city}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-signal-border bg-signal-soft text-signal">
                    <IconArrowRight className="h-4 w-4" />
                  </div>
                  {booking.trip && (
                    <span className="font-mono text-[11px] font-medium text-ink-caption tabular-nums">
                      {formatDuration(booking.trip.departure_time, booking.trip.arrival_time)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 text-right">
                  <p className="font-mono text-3xl font-extrabold leading-none tracking-tight text-ink sm:text-4xl">
                    {toCode}
                  </p>
                  <p className="mt-1.5 truncate text-sm font-semibold text-ink">
                    {booking.to_stop?.name ?? "—"}
                  </p>
                  {booking.to_stop?.city && (
                    <p className="truncate text-xs text-ink-caption">
                      {booking.to_stop.city}
                    </p>
                  )}
                </div>
              </div>

              {/* Structured Flight/Rail-style Metadata Grid */}
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Date
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-bold text-ink tabular-nums">
                    {booking.trip ? formatShortDate(booking.trip.departure_time) : "—"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Departure
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-bold text-ink tabular-nums">
                    {booking.trip ? `${formatTime(booking.trip.departure_time)} WIB` : "—"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Arrival
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-bold text-ink tabular-nums">
                    {booking.trip ? `${formatTime(booking.trip.arrival_time)} WIB` : "—"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Seat
                  </dt>
                  <dd className="mt-1 inline-flex rounded-md bg-ink px-2 py-0.5 font-mono text-sm font-bold text-white tabular-nums">
                    {booking.seat?.seat_number ?? "—"}
                  </dd>
                </div>
              </dl>

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
                <div>
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Fare Paid
                  </dt>
                  <dd className="mt-0.5 font-mono text-base font-bold text-ink tabular-nums">
                    {booking.trip ? formatPrice(booking.trip.price) : "—"}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                    Issued
                  </dt>
                  <dd className="mt-0.5 font-mono text-xs font-medium text-ink-secondary tabular-nums">
                    {formatDateTime(booking.created_at)}
                  </dd>
                </div>
              </dl>
            </div>

            <TicketPerforation />

            {/* Gate Verification Barcode Stub */}
            <div className="flex flex-col items-center justify-between gap-4 px-6 py-5 sm:flex-row">
              <div className="w-full sm:w-auto">
                <BoardingBarcode code={booking.id} />
                <p className="mt-1.5 font-mono text-[11px] tracking-[0.06em] text-ink-caption break-all">
                  {booking.id}
                </p>
              </div>
              <div className="w-full text-left sm:w-auto sm:text-right">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Boarding Gate Check
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Present this pass at {booking.from_stop?.name ?? "your terminal"} 15 min before
                  departure.
                </p>
              </div>
            </div>
          </TicketCard>

          {cancelError && <Alert className="no-print mt-4">{cancelError}</Alert>}

          {/* Cancellation Rule Action (pending bookings only) */}
          {booking.status === "pending" && (
            <div className="no-print mt-5">
              {confirming ? (
                <div className="rounded-xl border border-urgent-border bg-surface p-5">
                  <p className="text-sm font-bold text-ink">
                    Cancel booking {formatBookingCode(booking.id)}?
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Seat {booking.seat?.seat_number} will be immediately released for other
                    passengers.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="btn-danger"
                    >
                      {cancelling ? "Cancelling…" : "Yes, cancel booking"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(false)}
                      disabled={cancelling}
                      className="btn-ghost"
                    >
                      Keep ticket
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-ink">Need to change plans?</p>
                    <p className="text-xs text-ink-secondary">
                      Pending bookings can be cancelled before the trip&apos;s cutoff window.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCancelError("");
                      setConfirming(true);
                    }}
                    className="btn-danger shrink-0"
                  >
                    Cancel booking
                  </button>
                </div>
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
