"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { tripsApi } from "@/lib/api/trips";
import { errorStatus } from "@/lib/api/client";
import {
  deriveStationCode,
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { TicketCard, TicketPerforation } from "@/components/ui/TicketCard";
import { HorizontalRouteSpine, VerticalRouteSpine } from "@/components/ui/RouteSpine";
import { IconArrowLeft, IconArrowRight, IconBus, IconCompass } from "@/components/ui/Icons";
import type { StopEntry, TripDetail } from "@/types";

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
    const nextFromOrder = orderedStops.find((s) => s.stop.id === value)?.stop_order;
    const currentToOrder = orderedStops.find((s) => s.stop.id === toStopId)?.stop_order;
    if (nextFromOrder === undefined || currentToOrder === undefined || currentToOrder <= nextFromOrder) {
      setToStopId("");
    }
  }

  function handleSpineClick(entry: StopEntry) {
    if (!fromStopId) {
      if (entry.stop_order < orderedStops[orderedStops.length - 1].stop_order) {
        setFromStopId(entry.stop.id);
      }
      return;
    }
    if (fromStopOrder !== undefined && entry.stop_order > fromStopOrder) {
      setToStopId(entry.stop.id);
    } else if (entry.stop_order < orderedStops[orderedStops.length - 1].stop_order) {
      setFromStopId(entry.stop.id);
      setToStopId("");
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <TicketCard className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
            <IconCompass className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-ink">Departure not found</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            This scheduled trip does not exist or is no longer available.
          </p>
          <Link href="/" className="btn-ghost mt-5 w-full">
            <IconArrowLeft className="h-4 w-4" />
            Back to Departure Board
          </Link>
        </TicketCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-safe sm:px-6">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        <IconArrowLeft className="h-4 w-4" />
        Back to Departure Board
      </Link>

      {loading || !trip ? (
        <SkeletonGroup label="Loading trip details" className="mt-4 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </SkeletonGroup>
      ) : (
        <div className="mt-4 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          {/* Left: Schedule & Connected Route Spine */}
          <TicketCard>
            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                  {trip.route.name ?? "Intercity Route"}
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-2.5 py-1 font-mono text-xs font-medium text-ink-secondary">
                  <IconBus className="h-3.5 w-3.5 text-ink-caption" />
                  {trip.bus.name} · {trip.bus.columns_left}-{trip.bus.columns_right}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-4 rounded-xl border border-line bg-paper/70 px-4 py-4">
                <div>
                  <p className="font-mono text-2xl font-bold leading-none text-ink tabular-nums">
                    {formatTime(trip.departure_time)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ink-caption tabular-nums">
                    {formatShortDate(trip.departure_time)} · WIB
                  </p>
                </div>

                <div className="flex-1 text-center">
                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
                    {formatDuration(trip.departure_time, trip.arrival_time)}
                  </span>
                  <div className="mt-2 h-px w-full bg-line-strong" aria-hidden="true" />
                </div>

                <div className="text-right">
                  <p className="font-mono text-2xl font-bold leading-none text-ink tabular-nums">
                    {formatTime(trip.arrival_time)}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ink-caption tabular-nums">
                    {formatShortDate(trip.arrival_time)} · WIB
                  </p>
                </div>
              </div>

              {orderedStops.length >= 2 && (
                <div className="mt-5">
                  <HorizontalRouteSpine
                    stops={orderedStops}
                    fromStopId={fromStopId}
                    toStopId={toStopId}
                  />
                </div>
              )}
            </div>

            <TicketPerforation />

            <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold tracking-tight text-ink">
                  Route Corridor Stops
                </h2>
                <span className="font-mono text-[11px] text-ink-caption">
                  Click stops to set segment
                </span>
              </div>

              {orderedStops.length === 0 ? (
                <Alert className="mt-4">
                  This route has no stops configured yet and cannot be booked.
                </Alert>
              ) : (
                <VerticalRouteSpine
                  stops={orderedStops}
                  fromStopId={fromStopId}
                  toStopId={toStopId}
                  onSelectStop={handleSpineClick}
                  className="mt-4"
                />
              )}
            </div>
          </TicketCard>

          {/* Right: Sticky Segment Boarding Card */}
          <div className="lg:sticky lg:top-20">
            <TicketCard>
              <div className="p-6">
                <h2 className="text-lg font-bold tracking-tight text-ink">
                  Select Your Segment
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Seats are checked specifically for your boarding-to-alighting leg.
                </p>

                {orderedStops.length < 2 ? (
                  <Alert className="mt-5">
                    At least two stops are required before seats can be reserved.
                  </Alert>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="from-stop" className="label">
                        Boarding terminal
                      </label>
                      <SearchableSelect
                        id="from-stop"
                        value={fromStopId}
                        onChange={handleFromChange}
                        showCodePrefix
                        placeholder="Select boarding terminal"
                        searchPlaceholder="Search terminal or city…"
                        options={[
                          { value: "", label: "Select boarding terminal" },
                          ...orderedStops.slice(0, -1).map((entry) => ({
                            value: entry.stop.id,
                            label: entry.stop.name,
                            subtitle: `Stop ${String(entry.stop_order).padStart(2, "0")}${entry.stop.city ? ` · ${entry.stop.city}` : ""}`,
                            code: deriveStationCode(entry.stop.name, entry.stop.city),
                          })),
                        ]}
                      />
                    </div>

                    <div>
                      <label htmlFor="to-stop" className="label">
                        Alighting terminal
                      </label>
                      <SearchableSelect
                        id="to-stop"
                        value={toStopId}
                        onChange={setToStopId}
                        disabled={!fromStopId}
                        showCodePrefix
                        placeholder={
                          fromStopId ? "Select destination terminal" : "Pick boarding terminal first"
                        }
                        searchPlaceholder="Search terminal or city…"
                        options={[
                          { value: "", label: "Select destination terminal" },
                          ...destinationOptions.map((entry) => ({
                            value: entry.stop.id,
                            label: entry.stop.name,
                            subtitle: `Stop ${String(entry.stop_order).padStart(2, "0")}${entry.stop.city ? ` · ${entry.stop.city}` : ""}`,
                            code: deriveStationCode(entry.stop.name, entry.stop.city),
                          })),
                        ]}
                      />
                    </div>
                  </div>
                )}
              </div>

              <TicketPerforation />

              <div className="p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                      Seat Fare
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {trip.bus.total_seats}-seat coach
                    </p>
                  </div>
                  <p className="font-mono text-2xl font-bold text-ink tabular-nums">
                    {formatPrice(trip.price)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!fromStopId || !toStopId}
                  onClick={() =>
                    router.push(
                      `/trips/${tripId}/seats?from_stop_id=${encodeURIComponent(fromStopId)}&to_stop_id=${encodeURIComponent(toStopId)}`
                    )
                  }
                  className="btn-primary mt-5 w-full"
                >
                  <span>Inspect Cabin & Pick Seat</span>
                  <IconArrowRight className="h-4 w-4" />
                </button>
              </div>
            </TicketCard>
          </div>
        </div>
      )}
    </div>
  );
}
