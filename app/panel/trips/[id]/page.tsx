"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import {
  formatBookingCode,
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { PanelHeader } from "@/components/panel/Table";
import { BusCabinLegend, BusCabinMap } from "@/components/ui/BusCabinMap";
import { VerticalRouteSpine } from "@/components/ui/RouteSpine";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import {
  IconArrowLeft,
  IconCheck,
  IconSliders,
  IconX,
} from "@/components/ui/Icons";
import type { Booking, BookingStatus, SeatWithStatus, TripDetail } from "@/types";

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

export default function PanelTripInspectorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [trip, setTrip] = useState<TripDetail | null>(null);
  const [seats, setSeats] = useState<SeatWithStatus[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Split Operations Inspector state
  const [inspectedSeatId, setInspectedSeatId] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [manifestError, setManifestError] = useState("");

  // Edit Trip Slide-Over Drawer state
  const [editOpen, setEditOpen] = useState(false);
  const [departure, setDeparture] = useState("");
  const [arrival, setArrival] = useState("");
  const [price, setPrice] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([tripsApi.get(id), adminApi.listBookings({ trip_id: id })])
      .then(async ([tripDetail, tripBookings]) => {
        if (cancelled) return;
        setTrip(tripDetail);
        setBookings(tripBookings);
        setDeparture(toLocalInput(tripDetail.departure_time));
        setArrival(toLocalInput(tripDetail.arrival_time));
        setPrice(String(tripDetail.price));

        const ordered = [...(tripDetail.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order);
        if (ordered.length >= 2) {
          try {
            const seatGrid = await tripsApi.seats(id, {
              from_stop_id: ordered[0].stop.id,
              to_stop_id: ordered[ordered.length - 1].stop.id,
            });
            if (!cancelled) setSeats(seatGrid);
          } catch {
            // Leave seats empty if route stops unavailable
          }
        }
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

  const orderedStops = useMemo(
    () => [...(trip?.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order),
    [trip]
  );

  const stopOrderById = useMemo(
    () => new Map(orderedStops.map((s) => [s.stop.id, s.stop_order])),
    [orderedStops]
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.status === "pending" || b.status === "confirmed"),
    [bookings]
  );

  const listedCount = useMemo(
    () =>
      activeBookings.filter((b) => b.status === "confirmed" && b.resale?.status === "open").length,
    [activeBookings]
  );

  const transferredCount = useMemo(
    () => bookings.filter((b) => b.status === "transferred").length,
    [bookings]
  );

  // Group active bookings by seat ID to identify partial vs full occupancy & hover notes
  const bookingsBySeat = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of activeBookings) {
      const seatId = b.seat?.id;
      if (!seatId) continue;
      const list = map.get(seatId);
      if (list) list.push(b);
      else map.set(seatId, [b]);
    }
    return map;
  }, [activeBookings]);

  // Identify seats occupied ONLY on a partial segment (rendered in Transit Teal)
  // and seats currently listed for resale (rendered with dashed Signal Vermilion).
  const { adminDisplaySeats, partialSeatIds, listedSeatIds, seatNotes } = useMemo(() => {
    const minOrder = orderedStops[0]?.stop_order ?? 1;
    const maxOrder = orderedStops[orderedStops.length - 1]?.stop_order ?? 1;
    const partial = new Set<string>();
    const listed = new Set<string>();
    const notes = new Map<string, string>();

    const normalizedSeats: SeatWithStatus[] = seats.map((seat) => {
      const seatBookings = bookingsBySeat.get(seat.id) ?? [];
      if (seatBookings.length === 0) {
        notes.set(
          seat.id,
          seat.status === "booked" ? "Active passenger hold in progress" : "Open across full route"
        );
        return seat;
      }

      // Check if every leg between minOrder and maxOrder is covered
      const coversFullRoute = seatBookings.some((b) => {
        const fromO = stopOrderById.get(b.from_stop.id);
        const toO = stopOrderById.get(b.to_stop.id);
        return fromO === minOrder && toO === maxOrder;
      });

      const hasOpenResale = seatBookings.some(
        (b) => b.status === "confirmed" && b.resale?.status === "open"
      );
      if (hasOpenResale) listed.add(seat.id);

      const legSummary = seatBookings
        .map(
          (b) =>
            `${b.from_stop.name} → ${b.to_stop.name}${b.resale?.status === "open" ? " [LISTED]" : ""}`
        )
        .join(", ");
      notes.set(
        seat.id,
        `${seatBookings.length} ${seatBookings.length === 1 ? "booking" : "bookings"}: ${legSummary}`
      );

      if (!coversFullRoute && orderedStops.length > 2) {
        partial.add(seat.id);
        // Mark as available in underlying status so BusCabinMap renders reusable Teal state
        return { ...seat, status: "available" };
      }

      return { ...seat, status: "booked" };
    });

    return {
      adminDisplaySeats: normalizedSeats,
      partialSeatIds: partial,
      listedSeatIds: listed,
      seatNotes: notes,
    };
  }, [seats, bookingsBySeat, orderedStops, stopOrderById]);

  const inspectedSeat = useMemo(
    () => seats.find((s) => s.id === inspectedSeatId) ?? null,
    [seats, inspectedSeatId]
  );

  const visibleManifest = useMemo(() => {
    if (!inspectedSeatId) return bookings;
    return bookings.filter((b) => b.seat?.id === inspectedSeatId);
  }, [bookings, inspectedSeatId]);

  async function handleBookingStatus(bookingId: string, next: BookingStatus) {
    setBusyBookingId(bookingId);
    setManifestError("");
    try {
      const updated = await adminApi.updateBooking(bookingId, { status: next });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status: updated?.status ?? next,
                resale: updated?.resale ?? b.resale,
              }
            : b
        )
      );
    } catch {
      setManifestError("Unable to update booking status. Try again.");
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSavedBanner(false);

    const errors: Record<string, string> = {};
    if (!departure) errors.departure_time = "Departure time is required";
    if (!arrival) errors.arrival_time = "Arrival time is required";
    if (departure && arrival && new Date(arrival) <= new Date(departure)) {
      errors.arrival_time = "Arrival must be after departure";
    }
    if (!(Number(price) > 0)) errors.price = "Fare must be greater than 0";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const depIso = toIso(departure);
      const arrIso = toIso(arrival);
      const nextPrice = Number(price);
      await adminApi.updateTrip(id, {
        departure_time: depIso,
        arrival_time: arrIso,
        price: nextPrice,
      });
      setTrip((prev) =>
        prev
          ? {
              ...prev,
              departure_time: depIso,
              arrival_time: arrIso,
              price: nextPrice,
            }
          : prev
      );
      setEditOpen(false);
      setSavedBanner(true);
      router.refresh();
    } catch {
      setFormError("Couldn't update the trip schedule. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="text-lg font-bold text-ink">Trip not found</p>
        <Link href="/panel/trips" className="btn-ghost mt-4">
          <IconArrowLeft className="h-4 w-4" />
          Back to Trips
        </Link>
      </div>
    );
  }

  const occupiedSeatCount = bookingsBySeat.size;
  const totalSeatCount = trip?.bus.total_seats ?? seats.length;

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/panel/trips"
        className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <IconArrowLeft className="h-4 w-4" />
        Back to Trips
      </Link>

      {loading || !trip ? (
        <SkeletonGroup label="Loading trip operations inspector" className="mt-4 space-y-4">
          <Skeleton className="h-12 w-2/3" />
          <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
            <Skeleton className="h-96 w-80 rounded-2xl" />
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </SkeletonGroup>
      ) : (
        <>
          <div className="mt-2">
            <PanelHeader
              title={trip.route.name ?? "Trip Inspector"}
              description={`${trip.bus.name} · ${formatShortDate(trip.departure_time)} ${formatTime(trip.departure_time)}–${formatTime(trip.arrival_time)} WIB (${formatDuration(trip.departure_time, trip.arrival_time)}) · ${formatPrice(trip.price)}`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setFieldErrors({});
                    setEditOpen(true);
                  }}
                  className="btn-ghost min-h-10"
                >
                  <IconSliders className="h-4 w-4" />
                  Edit schedule
                </button>
              }
            />
          </div>

          {savedBanner && (
            <Alert tone="success" className="mb-5">
              Trip schedule and fare updated.
            </Alert>
          )}

          {/* Split Operations View: Cabin Occupancy Map + Passenger Manifest */}
          <div className="grid gap-6 xl:grid-cols-[auto_1fr] xl:items-start">
            {/* Left: Live Cabin Occupancy Inspector */}
            <section className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-4 border-b border-line pb-3.5">
                <div>
                  <h2 className="text-sm font-bold text-ink">Cabin Occupancy</h2>
                  <p className="mt-0.5 font-mono text-xs text-ink-caption tabular-nums">
                    {occupiedSeatCount} / {totalSeatCount} seats booked
                  </p>
                </div>
                {inspectedSeat && (
                  <button
                    type="button"
                    onClick={() => setInspectedSeatId(null)}
                    className="cursor-pointer rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:border-line-strong"
                  >
                    Clear seat {inspectedSeat.seat_number}
                  </button>
                )}
              </div>

              <div className="mt-4">
                <BusCabinLegend
                  showReusable={partialSeatIds.size > 0}
                  showResale={listedSeatIds.size > 0}
                  reusableLabel="Partial-leg booked"
                  resaleLabel="Listed for resale"
                  selectedLabel="Inspecting"
                  bookedLabel="Full-route booked"
                />
              </div>

              <div className="mt-5 flex justify-center overflow-x-auto">
                {adminDisplaySeats.length === 0 ? (
                  <div className="w-72 rounded-xl border border-line bg-paper p-6 text-center text-xs text-ink-secondary">
                    {orderedStops.length < 2
                      ? "Add at least 2 stops to this route to inspect live seat occupancy."
                      : "No seat grid found for this bus."}
                  </div>
                ) : (
                  <BusCabinMap
                    seats={adminDisplaySeats}
                    bus={trip.bus}
                    selectedSeatId={inspectedSeatId}
                    reusableSeatIds={partialSeatIds}
                    resaleSeatIds={listedSeatIds}
                    seatNotes={seatNotes}
                    allowSelectBooked
                    onSeatSelect={(seat) =>
                      setInspectedSeatId((prev) => (prev === seat.id ? null : seat.id))
                    }
                  />
                )}
              </div>
              <p className="mt-3 text-center text-xs text-ink-caption">
                Click any seat to filter its passenger manifest on the right.
              </p>
            </section>

            {/* Right: Trip Passenger Manifest & Route Corridor */}
            <div className="min-w-0 space-y-6">
              <section className="rounded-2xl border border-line bg-surface">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="text-base font-bold text-ink">
                      {inspectedSeat
                        ? `Seat ${inspectedSeat.seat_number} Manifest`
                        : "Trip Passenger Manifest"}
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {visibleManifest.length}{" "}
                      {visibleManifest.length === 1 ? "booking" : "bookings"}
                      {inspectedSeat ? ` on seat ${inspectedSeat.seat_number}` : " across all seats"}
                      {!inspectedSeat && listedCount > 0 && ` · ${listedCount} listed`}
                      {!inspectedSeat && transferredCount > 0 && ` · ${transferredCount} transferred`}
                    </p>
                  </div>

                  {inspectedSeat && (
                    <button
                      type="button"
                      onClick={() => setInspectedSeatId(null)}
                      className="cursor-pointer text-xs font-semibold text-signal hover:text-signal-hover"
                    >
                      Show all seats
                    </button>
                  )}
                </div>

                {manifestError && (
                  <div className="px-5 pt-4">
                    <Alert>{manifestError}</Alert>
                  </div>
                )}

                <div className="divide-y divide-line">
                  {visibleManifest.length === 0 ? (
                    <div className="px-5 py-12 text-center text-sm text-ink-secondary">
                      {inspectedSeat
                        ? `Seat ${inspectedSeat.seat_number} has no bookings on this trip.`
                        : "No passengers have booked this trip yet."}
                    </div>
                  ) : (
                    visibleManifest.map((booking) => {
                      const busy = busyBookingId === booking.id;
                      const isListed =
                        booking.status === "confirmed" && booking.resale?.status === "open";
                      const isTransferred = booking.status === "transferred";
                      const acquiredViaResale = Boolean(booking.resale?.acquired_from_listing_id);

                      return (
                        <div
                          key={booking.id}
                          className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 ${
                            isTransferred ? "bg-paper/45 opacity-80" : ""
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded border border-line bg-paper px-2 py-0.5 font-mono text-xs font-bold text-ink tabular-nums">
                                {booking.seat?.seat_number ?? "—"}
                              </span>
                              <span
                                className={`truncate text-sm font-semibold ${
                                  isTransferred ? "text-ink-secondary line-through" : "text-ink"
                                }`}
                              >
                                {booking.user?.name ?? booking.user?.email ?? "Passenger"}
                              </span>
                              <StatusBadge status={booking.status} />
                              {isListed && <StatusBadge status="listed" />}
                              {acquiredViaResale && !isTransferred && (
                                <span className="rounded border border-teal-border bg-teal-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-teal-dark">
                                  Resale Buyer
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-ink-secondary">
                              {booking.from_stop?.name} → {booking.to_stop?.name}
                              <span className="ml-2 font-mono text-[11px] text-ink-caption">
                                {formatBookingCode(booking.id)}
                              </span>
                              {isTransferred && (
                                <span className="ml-2 font-mono text-[11px] text-teal-dark">
                                  · Previous owner (transferred)
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {booking.status === "pending" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleBookingStatus(booking.id, "confirmed")}
                                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-confirmed-border bg-confirmed-soft px-2.5 py-1 text-xs font-semibold text-confirmed hover:bg-emerald-100 disabled:opacity-50"
                              >
                                <IconCheck className="h-3.5 w-3.5" />
                                Confirm
                              </button>
                            )}
                            {booking.status !== "cancelled" && !isTransferred && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleBookingStatus(booking.id, "cancelled")}
                                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-urgent-border bg-urgent-soft px-2.5 py-1 text-xs font-semibold text-urgent-dark hover:bg-red-100 disabled:opacity-50"
                              >
                                <IconX className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Corridor Stops Spine */}
              <section className="rounded-2xl border border-line bg-surface p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">Route Corridor Stops</h2>
                  <Link
                    href={`/panel/route-stops/${trip.route.id}`}
                    className="text-xs font-semibold text-signal hover:text-signal-hover"
                  >
                    Edit route stops →
                  </Link>
                </div>

                {orderedStops.length === 0 ? (
                  <p className="text-sm text-ink-secondary">
                    This route has no stops configured yet.
                  </p>
                ) : (
                  <VerticalRouteSpine stops={orderedStops} />
                )}
              </section>
            </div>
          </div>

          {/* Edit Schedule Slide-Over Drawer */}
          <SlideOverDrawer
            isOpen={editOpen}
            onClose={() => setEditOpen(false)}
            title="Edit Trip Schedule"
            subtitle={`${trip.route.name ?? "Route"} · ${trip.bus.name}`}
          >
            <form onSubmit={handleSaveSchedule} className="flex flex-col gap-4" noValidate>
              {formError && <Alert>{formError}</Alert>}

              <div>
                <label htmlFor="edit-departure" className="label">
                  Departure
                </label>
                <input
                  id="edit-departure"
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
                <label htmlFor="edit-arrival" className="label">
                  Arrival
                </label>
                <input
                  id="edit-arrival"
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

              <div>
                <label htmlFor="edit-price" className="label">
                  Fare (IDR)
                </label>
                <input
                  id="edit-price"
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="input font-mono"
                />
                {fieldErrors.price && (
                  <p className="mt-1.5 text-xs font-medium text-urgent-dark">
                    {fieldErrors.price}
                  </p>
                )}
              </div>

              <div className="mt-2 flex gap-2.5 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="btn-ghost flex-1"
                >
                  Cancel
                </button>
                <button type="submit" disabled={isSaving} className="btn-primary flex-1">
                  {isSaving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </SlideOverDrawer>
        </>
      )}
    </div>
  );
}
