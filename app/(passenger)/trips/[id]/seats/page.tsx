"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { seatHoldsApi } from "@/lib/api/seatHolds";
import { errorStatus, isApiError } from "@/lib/api/client";
import {
  deriveStationCode,
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { BusCabinLegend, BusCabinMap } from "@/components/ui/BusCabinMap";
import { HorizontalRouteSpine } from "@/components/ui/RouteSpine";
import { TicketCard, TicketPerforation } from "@/components/ui/TicketCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBus,
  IconClock,
  IconLock,
  IconRefresh,
  IconX,
} from "@/components/ui/Icons";
import type { SeatHold, SeatWithStatus, TripDetail } from "@/types";

interface RecoveryNotice {
  kind: "conflict" | "expired" | "error";
  title: string;
  detail: string;
}

const HOLD_TOTAL_SECONDS = 300;

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
  const [fullRouteSeats, setFullRouteSeats] = useState<SeatWithStatus[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedSeat, setSelectedSeat] = useState<SeatWithStatus | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<SeatWithStatus | null>(null);
  const [hold, setHold] = useState<SeatHold | null>(null);
  const [holdDurationSeconds, setHoldDurationSeconds] = useState(HOLD_TOTAL_SECONDS);
  const [holding, setHolding] = useState(false);
  const [releasing, setReleasing] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [booking, setBooking] = useState(false);
  const [recovery, setRecovery] = useState<RecoveryNotice | null>(null);

  const holdInFlightRef = useRef(false);
  const bookingInFlightRef = useRef(false);
  const bookingAttemptRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const refreshSeatAvailability = useCallback(
    async (tripDetail: TripDetail | null) => {
      if (!fromStopId || !toStopId) return;
      try {
        const segmentSeats = await tripsApi.seats(tripId, {
          from_stop_id: fromStopId,
          to_stop_id: toStopId,
        });
        setSeats(segmentSeats);

        const ordered = [...(tripDetail?.stops ?? [])].sort(
          (a, b) => a.stop_order - b.stop_order
        );
        if (ordered.length > 2) {
          const firstId = ordered[0].stop.id;
          const lastId = ordered[ordered.length - 1].stop.id;
          if (fromStopId !== firstId || toStopId !== lastId) {
            const fullSeats = await tripsApi.seats(tripId, {
              from_stop_id: firstId,
              to_stop_id: lastId,
            });
            setFullRouteSeats(fullSeats);
          }
        }
      } catch {
        // Keep current seats visible on background refresh error
      }
    },
    [tripId, fromStopId, toStopId]
  );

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
      .then(async ([tripRes, seatsRes]) => {
        if (cancelled) return;
        setTrip(tripRes);
        setSeats(seatsRes);

        // If this is a multi-stop route and user chose a sub-segment, query full-route
        // occupancy once to truthfully highlight segment-reusable seats in Transit Teal.
        const ordered = [...(tripRes.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order);
        if (ordered.length > 2) {
          const firstId = ordered[0].stop.id;
          const lastId = ordered[ordered.length - 1].stop.id;
          if (fromStopId !== firstId || toStopId !== lastId) {
            try {
              const full = await tripsApi.seats(tripId, {
                from_stop_id: firstId,
                to_stop_id: lastId,
              });
              if (!cancelled) setFullRouteSeats(full);
            } catch {
              // Non-fatal enhancement
            }
          }
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError("Unable to load the cabin seat map. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tripId, fromStopId, toStopId, router]);

  const orderedStops = useMemo(
    () => [...(trip?.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order),
    [trip]
  );

  const fromStop = useMemo(
    () => orderedStops.find((s) => s.stop.id === fromStopId)?.stop,
    [orderedStops, fromStopId]
  );
  const toStop = useMemo(
    () => orderedStops.find((s) => s.stop.id === toStopId)?.stop,
    [orderedStops, toStopId]
  );

  // Seats available for THIS segment but booked on another leg of the full route.
  const reusableSeatIds = useMemo(() => {
    const set = new Set<string>();
    if (!fullRouteSeats) return set;
    const bookedOnAnyLeg = new Set(
      fullRouteSeats.filter((s) => s.status === "booked").map((s) => s.id)
    );
    for (const seat of seats) {
      if (seat.status === "available" && bookedOnAnyLeg.has(seat.id)) {
        set.add(seat.id);
      }
    }
    return set;
  }, [seats, fullRouteSeats]);

  const seatNotes = useMemo(() => {
    const notes = new Map<string, string>();
    for (const seat of seats) {
      if (seat.status === "booked") {
        notes.set(seat.id, "Occupied on your selected segment");
      } else if (reusableSeatIds.has(seat.id)) {
        notes.set(seat.id, "Available for your segment · occupied on another leg");
      } else {
        notes.set(seat.id, "Available for the full route");
      }
    }
    return notes;
  }, [seats, reusableSeatIds]);

  const availableCount = seats.filter((s) => s.status === "available").length;

  useEffect(() => {
    if (!hold) return;
    // Display only. PostgreSQL remains authoritative on hold validity.
    const remainingAtResponse = Math.max(
      0,
      Date.parse(hold.expires_at) - Date.parse(hold.server_time)
    );
    const totalSec = Math.max(1, Math.ceil(remainingAtResponse / 1000));
    setHoldDurationSeconds(Math.max(HOLD_TOTAL_SECONDS, totalSec));
    const deadline = performance.now() + remainingAtResponse;
    let expired = false;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setRemainingSeconds(remaining);
      if (remaining === 0 && !expired) {
        expired = true;
        setHold(null);
        setSelectedSeat(null);
        bookingAttemptRef.current = null;
        setRecovery({
          kind: "expired",
          title: "Seat hold expired",
          detail:
            "Your 5-minute reservation lock timed out and the seat was released back to the cabin. Pick any available seat below to lock a fresh hold.",
        });
        void refreshSeatAvailability(trip);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [hold, trip, refreshSeatAvailability]);

  async function selectSeat(seat: SeatWithStatus) {
    if (
      !trip ||
      !fromStopId ||
      !toStopId ||
      bookingInFlightRef.current ||
      holdInFlightRef.current
    ) {
      return;
    }
    if (selectedSeat?.id === seat.id && hold) return;

    holdInFlightRef.current = true;
    setHolding(true);
    setRecovery(null);
    let releasedExisting = !hold;

    try {
      if (hold) {
        await seatHoldsApi.release(hold.id);
        releasedExisting = true;
        setHold(null);
        bookingAttemptRef.current = null;
      }
      setSelectedSeat(seat);
      const created = await seatHoldsApi.create({
        trip_id: trip.id,
        seat_id: seat.id,
        from_stop_id: fromStopId,
        to_stop_id: toStopId,
      });
      setHold(created);
    } catch (err) {
      const status = errorStatus(err);
      if (status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
        );
        return;
      }
      if (!releasedExisting) {
        setRecovery({
          kind: "error",
          title: "Could not switch seats",
          detail: "Unable to release your current seat hold. Try confirming or releasing it first.",
        });
        return;
      }
      if (status === 409) {
        setRecovery({
          kind: "conflict",
          title: `Seat ${seat.seat_number} was just taken`,
          detail:
            "Another passenger locked or booked this seat moments ago. The cabin map has been refreshed — choose another available seat.",
        });
        void refreshSeatAvailability(trip);
      } else {
        setRecovery({
          kind: "error",
          title: "Unable to lock seat",
          detail: "The reservation lock could not be created. Please select a seat again.",
        });
      }
      setSelectedSeat(null);
    } finally {
      holdInFlightRef.current = false;
      setHolding(false);
    }
  }

  async function releaseCurrentHold() {
    if (!hold || holdInFlightRef.current || bookingInFlightRef.current) return;
    holdInFlightRef.current = true;
    setReleasing(true);
    try {
      await seatHoldsApi.release(hold.id);
      setHold(null);
      setSelectedSeat(null);
      bookingAttemptRef.current = null;
      void refreshSeatAvailability(trip);
    } catch {
      setRecovery({
        kind: "error",
        title: "Could not release hold",
        detail: "Please try releasing the seat again.",
      });
    } finally {
      holdInFlightRef.current = false;
      setReleasing(false);
    }
  }

  async function handleBook() {
    if (!selectedSeat || !hold || bookingInFlightRef.current) return;
    bookingInFlightRef.current = true;
    setBooking(true);
    setRecovery(null);

    const fingerprint = hold.id;
    if (bookingAttemptRef.current?.fingerprint !== fingerprint) {
      bookingAttemptRef.current = { fingerprint, key: crypto.randomUUID() };
    }

    try {
      const created = await seatHoldsApi.confirm(hold.id, bookingAttemptRef.current.key);
      router.push(`/bookings/${created.id}?booked=true`);
    } catch (err) {
      const status = errorStatus(err);
      if (status === 409 && isApiError(err) && err.message.includes("idempotency key")) {
        bookingAttemptRef.current = null;
        setRecovery({
          kind: "error",
          title: "Booking request changed",
          detail: "Your confirmation key reset. Click Confirm Booking again to complete your ticket.",
        });
      } else if (status === 410) {
        setHold(null);
        setSelectedSeat(null);
        bookingAttemptRef.current = null;
        setRecovery({
          kind: "expired",
          title: "Seat hold expired",
          detail:
            "Your 5-minute hold expired before confirmation reached the server. Select an available seat to start a new hold.",
        });
        void refreshSeatAvailability(trip);
      } else if (status === 409) {
        const lostSeatNumber = selectedSeat.seat_number;
        setSeats((prev) =>
          prev.map((s) => (s.id === selectedSeat.id ? { ...s, status: "booked" } : s))
        );
        setSelectedSeat(null);
        setHold(null);
        bookingAttemptRef.current = null;
        setRecovery({
          kind: "conflict",
          title: `Seat ${lostSeatNumber} is no longer available`,
          detail:
            "This seat was confirmed by another passenger. Pick any highlighted available seat on the cabin map.",
        });
        void refreshSeatAvailability(trip);
      } else if (status === 401) {
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`
        );
      } else {
        setRecovery({
          kind: "error",
          title: "Confirmation failed",
          detail: "Something went wrong while confirming your booking. Please try again.",
        });
      }
      bookingInFlightRef.current = false;
      setBooking(false);
    }
  }

  if (!fromStopId || !toStopId) return null;

  const isUrgent = Boolean(hold && remainingSeconds > 0 && remainingSeconds < 60);
  const progressPercent = hold
    ? Math.max(0, Math.min(100, (remainingSeconds / holdDurationSeconds) * 100))
    : 0;
  const fromCode = deriveStationCode(fromStop?.name, fromStop?.city);
  const toCode = deriveStationCode(toStop?.name, toStop?.city);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-36 sm:px-6 lg:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
        >
          <IconArrowLeft className="h-4 w-4" />
          Change boarding segment
        </Link>

        {trip && (
          <div className="flex items-center gap-2 font-mono text-xs text-ink-secondary tabular-nums">
            <IconBus className="h-3.5 w-3.5 text-ink-caption" />
            <span>{trip.bus.name}</span>
            <span aria-hidden="true" className="text-line-strong">
              ·
            </span>
            <span>{availableCount} seats free on segment</span>
          </div>
        )}
      </div>

      {loading || !trip ? (
        <SkeletonGroup
          label="Loading cabin deck"
          className="mt-5 grid gap-6 lg:grid-cols-[1fr_400px]"
        >
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="mx-auto h-96 w-72 rounded-3xl" />
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </SkeletonGroup>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
          {/* Left Column: Cabin Deck Schematic */}
          <section aria-label="Coach cabin map" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                  {trip.route.name ?? "Bus Cabin Deck"}
                </h1>
                <p className="mt-1 text-sm text-ink-secondary">
                  {fromStop?.name ?? "Origin"} → {toStop?.name ?? "Destination"} ·{" "}
                  <span className="font-mono text-xs tabular-nums">
                    {formatShortDate(trip.departure_time)} · {formatTime(trip.departure_time)} WIB
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => void refreshSeatAvailability(trip)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
              >
                <IconRefresh className="h-3.5 w-3.5" />
                Refresh map
              </button>
            </div>

            {orderedStops.length >= 2 && (
              <div className="mt-4 rounded-xl border border-line bg-paper/60 px-4 py-3">
                <HorizontalRouteSpine
                  stops={orderedStops}
                  fromStopId={fromStopId}
                  toStopId={toStopId}
                />
              </div>
            )}

            {loadError && <Alert className="mt-4">{loadError}</Alert>}

            {/* Legend & Hovered Seat Readout */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <BusCabinLegend showReusable={reusableSeatIds.size > 0} />

              <div
                aria-live="polite"
                className="min-h-6 font-mono text-xs text-ink-secondary tabular-nums"
              >
                {hoveredSeat ? (
                  <span>
                    Seat <strong className="text-ink">{hoveredSeat.seat_number}</strong> ·{" "}
                    {seatNotes.get(hoveredSeat.id)}
                  </span>
                ) : (
                  <span className="text-ink-caption">
                    Tap or click any available seat to lock a 5-min hold
                  </span>
                )}
              </div>
            </div>

            {/* Bus Architectural Map */}
            <div className="mt-6 flex justify-center overflow-x-auto pb-2">
              {seats.length === 0 ? (
                <div className="w-full rounded-xl border border-line bg-paper px-6 py-12 text-center text-sm text-ink-secondary">
                  No seats are configured for this coach.
                </div>
              ) : (
                <BusCabinMap
                  seats={seats}
                  bus={trip.bus}
                  selectedSeatId={selectedSeat?.id}
                  isHeld={Boolean(hold)}
                  isHoldUrgent={isUrgent}
                  reusableSeatIds={reusableSeatIds}
                  seatNotes={seatNotes}
                  onSeatSelect={selectSeat}
                  onSeatHover={setHoveredSeat}
                />
              )}
            </div>

            {reusableSeatIds.size > 0 && (
              <p className="mt-4 rounded-xl border border-teal-border bg-teal-soft px-4 py-2.5 text-xs text-teal-dark">
                Seats marked in teal are occupied on another leg of this route but completely open
                for your <strong className="font-semibold">{fromCode} → {toCode}</strong> segment.
              </p>
            )}
          </section>

          {/* Right Column: Sticky Live Boarding Pass */}
          <aside className="lg:sticky lg:top-20" aria-label="Live boarding pass">
            <TicketCard>
              {/* Active Hold Countdown Strip */}
              {hold && selectedSeat && (
                <div
                  className={`rounded-t-2xl border-b px-5 py-3.5 transition-colors ${
                    isUrgent
                      ? "border-urgent-border bg-urgent-soft"
                      : "border-hold-border bg-hold-soft"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        isUrgent ? "text-urgent-dark" : "text-hold-dark"
                      }`}
                    >
                      <IconLock className="h-3.5 w-3.5" />
                      Seat {selectedSeat.seat_number} locked for your session
                    </span>
                    <span
                      role="status"
                      className={`inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums ${
                        isUrgent ? "text-urgent" : "text-hold-dark"
                      }`}
                    >
                      <IconClock className="h-3.5 w-3.5" />
                      {formatCountdown(remainingSeconds)}
                    </span>
                  </div>

                  {/* Server-Synced Countdown Bar */}
                  <div
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface/80"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${
                        isUrgent ? "bg-urgent" : "bg-hold"
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Boarding Pass Core */}
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-ink">
                      Boarding Pass Preview
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-ink-caption tabular-nums">
                      {formatShortDate(trip.departure_time)}
                    </p>
                  </div>
                  {hold ? (
                    <StatusBadge status="held" />
                  ) : holding ? (
                    <span className="rounded-md border border-line bg-paper px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-ink-secondary">
                      Locking…
                    </span>
                  ) : (
                    <span className="rounded-md border border-line bg-paper px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-ink-caption">
                      Draft
                    </span>
                  )}
                </div>

                {/* Inline Recovery Card for 409 Conflict / 410 Expiry */}
                {recovery && (
                  <div
                    role="alert"
                    className={`mt-4 rounded-xl border p-4 ${
                      recovery.kind === "expired"
                        ? "border-hold-border bg-hold-soft text-hold-dark"
                        : "border-urgent-border bg-urgent-soft text-urgent-dark"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{recovery.title}</p>
                        <p className="mt-1 text-xs leading-relaxed opacity-90">
                          {recovery.detail}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="rounded bg-surface/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                            {availableCount} seats available
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setRecovery(null);
                              void refreshSeatAvailability(trip);
                            }}
                            className="cursor-pointer text-xs font-semibold underline underline-offset-2"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Origin -> Destination Station Codes */}
                <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-line bg-paper/70 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="font-mono text-2xl font-bold leading-none text-ink">
                      {fromCode}
                    </p>
                    <p className="mt-1 truncate text-xs font-medium text-ink-secondary">
                      {fromStop?.name ?? "—"}
                    </p>
                  </div>
                  <div className="flex flex-col items-center">
                    <IconArrowRight className="h-4 w-4 text-signal" />
                    <span className="mt-0.5 font-mono text-[10px] text-ink-caption tabular-nums">
                      {formatDuration(trip.departure_time, trip.arrival_time)}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <p className="font-mono text-2xl font-bold leading-none text-ink">
                      {toCode}
                    </p>
                    <p className="mt-1 truncate text-xs font-medium text-ink-secondary">
                      {toStop?.name ?? "—"}
                    </p>
                  </div>
                </div>

                {/* Structured Ticket Metadata Grid */}
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Departure
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                      {formatTime(trip.departure_time)} WIB
                    </dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Arrival
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                      {formatTime(trip.arrival_time)} WIB
                    </dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Selected Seat
                    </dt>
                    <dd className="mt-0.5 font-mono text-base font-bold text-ink tabular-nums">
                      {selectedSeat ? selectedSeat.seat_number : "None"}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Coach
                    </dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold text-ink">
                      {trip.bus.name}
                    </dd>
                  </div>
                </dl>
              </div>

              <TicketPerforation />

              {/* Fare & Confirm CTA */}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                    Total Fare
                  </span>
                  <span className="font-mono text-2xl font-bold text-ink tabular-nums">
                    {formatPrice(trip.price)}
                  </span>
                </div>

                {selectedSeat ? (
                  <div className="mt-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleBook}
                      disabled={booking || !hold || holding || releasing}
                      className="btn-primary w-full"
                    >
                      {booking
                        ? "Confirming ticket…"
                        : holding
                          ? "Locking seat…"
                          : `Confirm Seat ${selectedSeat.seat_number}`}
                    </button>

                    {hold && !booking && (
                      <button
                        type="button"
                        onClick={releaseCurrentHold}
                        disabled={releasing || holding}
                        className="btn-ghost w-full min-h-10 text-xs"
                      >
                        <IconX className="h-3.5 w-3.5" />
                        {releasing ? "Releasing hold…" : "Release seat hold"}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-paper/70 px-4 py-3 text-center text-xs text-ink-secondary">
                    Select an open seat on the cabin map to lock it for 5 minutes and confirm your ticket.
                  </div>
                )}
              </div>
            </TicketCard>
          </aside>
        </div>
      )}

      {/* Mobile Sticky Bottom Hold Bar (<lg) */}
      {selectedSeat && trip && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-surface/95 px-4 py-3 shadow-[0_-6px_24px_rgba(20,23,31,0.08)] lg:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  Seat {selectedSeat.seat_number}
                </span>
                {hold && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      isUrgent
                        ? "bg-urgent-soft text-urgent"
                        : "bg-hold-soft text-hold-dark"
                    }`}
                  >
                    {formatCountdown(remainingSeconds)}
                  </span>
                )}
              </div>
              <p className="font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                {formatPrice(trip.price)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleBook}
              disabled={booking || !hold || holding || releasing}
              className="btn-primary shrink-0 px-5"
            >
              {booking ? "Confirming…" : hold ? "Confirm Booking" : "Locking…"}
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
