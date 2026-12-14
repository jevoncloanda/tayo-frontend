"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api/admin";
import { stopsApi } from "@/lib/api/stops";
import { tripsApi } from "@/lib/api/trips";
import {
  formatBookingCode,
  formatDateTime,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PanelHeader } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import {
  IconArrowRight,
  IconBus,
  IconCheck,
  IconX,
} from "@/components/ui/Icons";
import type { Booking, BookingStatus, TripSummary } from "@/types";

interface Overview {
  bookings: Booking[];
  trips: TripSummary[];
  buses: number;
  routes: number;
  stops: number;
}

export default function PanelOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      adminApi.listBookings(),
      tripsApi.list(),
      adminApi.listBuses(),
      adminApi.listRoutes(),
      stopsApi.list(),
    ])
      .then(([bookings, trips, buses, routes, stops]) => {
        if (cancelled) return;
        setData({
          bookings,
          trips,
          buses: buses.length,
          routes: routes.length,
          stops: stops.length,
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError("Unable to load dispatch overview. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleQuickAction(bookingId: string, status: BookingStatus) {
    setBusyId(bookingId);
    setActionError("");
    try {
      const updated = await adminApi.updateBooking(bookingId, { status });
      setData((prev) =>
        prev
          ? {
              ...prev,
              bookings: prev.bookings.map((b) =>
                b.id === bookingId ? { ...b, status: updated?.status ?? status } : b
              ),
            }
          : prev
      );
    } catch {
      setActionError("Could not update that booking status. Try again.");
    } finally {
      setBusyId(null);
    }
  }

  const pendingBookings = data?.bookings.filter((b) => b.status === "pending") ?? [];
  const confirmedCount = data?.bookings.filter((b) => b.status === "confirmed").length ?? 0;
  const upcomingTrips = (data?.trips ?? []).slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Dispatch Overview"
        description="Live operational counters, pending confirmations, and scheduled departures."
        action={
          <Link href="/panel/trips" className="btn-primary min-h-10 text-xs sm:text-sm">
            Manage Trips
            <IconArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {loadError && <Alert className="mb-5">{loadError}</Alert>}
      {actionError && <Alert className="mb-5">{actionError}</Alert>}

      {loading ? (
        <SkeletonGroup label="Loading dispatch overview" className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </SkeletonGroup>
      ) : (
        data && (
          <>
            {/* Compact Operational Counters Strip (not card-soup: single unified ledger bar) */}
            <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-line">
              <Link
                href="/panel/bookings"
                className="group p-4 transition-colors hover:bg-paper/70"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Pending Queue
                </p>
                <p
                  className={`mt-1.5 font-mono text-3xl font-extrabold tabular-nums ${
                    pendingBookings.length > 0 ? "text-hold-dark" : "text-ink"
                  }`}
                >
                  {pendingBookings.length}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">Awaiting confirmation</p>
              </Link>

              <Link
                href="/panel/bookings"
                className="group p-4 transition-colors hover:bg-paper/70"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Total Bookings
                </p>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-ink tabular-nums">
                  {data.bookings.length}
                </p>
                <p className="mt-1 font-mono text-xs text-confirmed tabular-nums">
                  {confirmedCount} confirmed
                </p>
              </Link>

              <Link
                href="/panel/trips"
                className="group p-4 transition-colors hover:bg-paper/70"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Active Trips
                </p>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-ink tabular-nums">
                  {data.trips.length}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">Scheduled runs</p>
              </Link>

              <Link
                href="/panel/buses"
                className="group p-4 transition-colors hover:bg-paper/70"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Fleet Coaches
                </p>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-ink tabular-nums">
                  {data.buses}
                </p>
                <p className="mt-1 text-xs text-ink-secondary">Active vehicles</p>
              </Link>

              <Link
                href="/panel/routes"
                className="group p-4 transition-colors hover:bg-paper/70"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                  Network
                </p>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-ink tabular-nums">
                  {data.routes}
                </p>
                <p className="mt-1 font-mono text-xs text-ink-secondary tabular-nums">
                  routes · {data.stops} stops
                </p>
              </Link>
            </div>

            {/* Two-Column Operations Grid: Live Action Queue + Upcoming Departures */}
            <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
              {/* Live Action Queue: Pending Bookings with 1-click confirm/cancel */}
              <section aria-label="Pending confirmations queue">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold tracking-tight text-ink">
                      Pending Confirmation Queue
                    </h2>
                    <span className="rounded bg-hold-soft px-2 py-0.5 font-mono text-xs font-bold text-hold-dark tabular-nums">
                      {pendingBookings.length}
                    </span>
                  </div>
                  <Link
                    href="/panel/bookings"
                    className="text-xs font-semibold text-signal hover:text-signal-hover"
                  >
                    All bookings →
                  </Link>
                </div>

                <div className="overflow-hidden rounded-xl border border-line bg-surface divide-y divide-line">
                  {pendingBookings.length === 0 ? (
                    <div className="px-5 py-12 text-center">
                      <p className="text-sm font-semibold text-ink">Queue is clear</p>
                      <p className="mt-1 text-xs text-ink-secondary">
                        All passenger bookings are either confirmed or cancelled.
                      </p>
                    </div>
                  ) : (
                    pendingBookings.slice(0, 8).map((booking) => {
                      const busy = busyId === booking.id;
                      return (
                        <div
                          key={booking.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-ink-caption tabular-nums">
                                {formatBookingCode(booking.id)}
                              </span>
                              <span className="truncate text-sm font-semibold text-ink">
                                {booking.user?.name ?? booking.user?.email ?? "Passenger"}
                              </span>
                              <span className="rounded border border-line bg-paper px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink tabular-nums">
                                Seat {booking.seat?.seat_number ?? "—"}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink-secondary">
                              {booking.trip?.route?.name ?? "Route"} · {booking.from_stop?.name} →{" "}
                              {booking.to_stop?.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-ink-caption tabular-nums">
                              {formatDateTime(booking.created_at)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleQuickAction(booking.id, "confirmed")}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-confirmed-border bg-confirmed-soft px-2.5 py-1 text-xs font-semibold text-confirmed transition-colors hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <IconCheck className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleQuickAction(booking.id, "cancelled")}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-urgent-border bg-urgent-soft px-2.5 py-1 text-xs font-semibold text-urgent-dark transition-colors hover:bg-red-100 disabled:opacity-50"
                            >
                              <IconX className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Scheduled Departures */}
              <section aria-label="Upcoming trips">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold tracking-tight text-ink">
                    Scheduled Trips
                  </h2>
                  <Link
                    href="/panel/trips"
                    className="text-xs font-semibold text-signal hover:text-signal-hover"
                  >
                    All trips →
                  </Link>
                </div>

                <div className="overflow-hidden rounded-xl border border-line bg-surface divide-y divide-line">
                  {upcomingTrips.length === 0 ? (
                    <div className="px-5 py-12 text-center text-sm text-ink-secondary">
                      No trips scheduled yet.
                    </div>
                  ) : (
                    upcomingTrips.map((trip) => (
                      <Link
                        key={trip.id}
                        href={`/panel/trips/${trip.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-paper/70"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {trip.route?.name ?? "Route"}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                            <span className="inline-flex items-center gap-1">
                              <IconBus className="h-3 w-3 text-ink-caption" />
                              {trip.bus?.name}
                            </span>
                            <span aria-hidden="true" className="text-line-strong">
                              ·
                            </span>
                            <span className="font-mono text-[11px] tabular-nums">
                              {formatShortDate(trip.departure_time)}{" "}
                              {formatTime(trip.departure_time)}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-xs font-bold text-ink tabular-nums">
                            {formatPrice(trip.price)}
                          </p>
                          <span className="text-[11px] font-semibold text-signal">
                            Inspect →
                          </span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>

                {/* Recent Activity Snippet */}
                {data.bookings.length > 0 && (
                  <div className="mt-6">
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-[0.06em] text-ink-secondary">
                      Recent Ledger Activity
                    </h3>
                    <div className="overflow-hidden rounded-xl border border-line bg-surface divide-y divide-line">
                      {data.bookings.slice(0, 4).map((booking) => (
                        <div
                          key={booking.id}
                          className="flex items-center justify-between gap-3 px-4 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink">
                              {booking.user?.name ?? booking.user?.email ?? "Passenger"}{" "}
                              <span className="font-mono text-ink-caption">
                                · {booking.seat?.seat_number}
                              </span>
                            </p>
                            <p className="truncate text-[11px] text-ink-secondary">
                              {booking.trip?.route?.name}
                            </p>
                          </div>
                          <StatusBadge status={booking.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
