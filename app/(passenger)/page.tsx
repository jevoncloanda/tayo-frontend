"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { stopsApi } from "@/lib/api/stops";
import { tripsApi } from "@/lib/api/trips";
import { deriveStationCode, getQuickDates } from "@/lib/format";
import { TripCard } from "@/components/trip/TripCard";
import { Alert } from "@/components/ui/Alert";
import { CardSkeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import type { SelectOption } from "@/components/ui/SearchableSelect";
import {
  IconBus,
  IconCalendar,
  IconRefresh,
  IconSearch,
  IconSwap,
} from "@/components/ui/Icons";
import type { Stop, TripSummary } from "@/types";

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

  const quickDates = useMemo(() => getQuickDates(7), []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([stopsApi.list(), tripsApi.list()])
      .then(([stopList, tripList]) => {
        if (cancelled) return;
        setStops(stopList);
        setTrips(tripList);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError("Unable to reach the departure schedule service. Try refreshing.");
        }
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

  const runSearch = useCallback(
    async (params: { from: string; to: string; dateVal: string }) => {
      setTripsLoading(true);
      setHasSearched(Boolean(params.from || params.to || params.dateVal));
      setLoadError("");

      try {
        const result = await tripsApi.list({
          from_stop_id: params.from || undefined,
          to_stop_id: params.to || undefined,
          date: params.dateVal || undefined,
        });
        setTrips(result);
      } catch {
        setTrips([]);
        setLoadError("Could not load departures for those filters. Please try again.");
      } finally {
        setTripsLoading(false);
      }
    },
    []
  );

  const stopOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: "Any terminal", subtitle: "Show all departures" },
      ...stops.map((stop) => ({
        value: stop.id,
        label: stop.name,
        subtitle: stop.city ?? undefined,
        code: deriveStationCode(stop.name, stop.city),
      })),
    ],
    [stops]
  );

  const destinationOptions = useMemo<SelectOption[]>(
    () => stopOptions.filter((opt) => !opt.value || opt.value !== fromStopId),
    [stopOptions, fromStopId]
  );

  function handleFromChange(value: string) {
    setFromStopId(value);
    if (value && value === toStopId) setToStopId("");
  }

  function handleSwap() {
    const nextFrom = toStopId;
    const nextTo = fromStopId;
    setFromStopId(nextFrom);
    setToStopId(nextTo);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runSearch({ from: fromStopId, to: toStopId, dateVal: date });
  }

  function handleQuickDate(iso: string) {
    const nextDate = date === iso ? "" : iso;
    setDate(nextDate);
    void runSearch({ from: fromStopId, to: toStopId, dateVal: nextDate });
  }

  function handleReset() {
    setFromStopId("");
    setToStopId("");
    setDate("");
    void runSearch({ from: "", to: "", dateVal: "" });
  }

  const hasDirectSegment = Boolean(fromStopId && toStopId);
  const hasFilters = Boolean(fromStopId || toStopId || date);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-safe sm:px-6">
      {/* Departure Board Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            Departure Board
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Select your boarding and alighting terminals to inspect live coach schedules and reserve a seat.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-ink-secondary tabular-nums">
          <span className="h-2 w-2 rounded-full bg-confirmed" aria-hidden="true" />
          <span>WIB · UTC+7</span>
          <span aria-hidden="true" className="text-line-strong">
            |
          </span>
          <span>
            {tripsLoading ? "—" : trips.length}{" "}
            {trips.length === 1 ? "departure" : "departures"}
          </span>
        </div>
      </div>

      {/* High-Contrast Ticket Composer */}
      <section aria-label="Search departures" className="mt-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line-strong bg-surface"
        >
          <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-[1fr_auto_1fr_180px_auto] lg:items-end">
            <div>
              <label htmlFor="from-stop" className="label">
                Origin terminal
              </label>
              <SearchableSelect
                id="from-stop"
                value={fromStopId}
                onChange={handleFromChange}
                disabled={stopsLoading}
                loading={stopsLoading}
                showCodePrefix
                placeholder="Any origin terminal"
                searchPlaceholder="Search terminal, city, or code…"
                options={stopOptions}
              />
            </div>

            <div className="flex items-center justify-center lg:pb-0.5">
              <button
                type="button"
                onClick={handleSwap}
                disabled={!fromStopId && !toStopId}
                aria-label="Swap origin and destination"
                title="Swap origin and destination"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-line bg-paper text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconSwap className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="to-stop" className="label">
                Destination terminal
              </label>
              <SearchableSelect
                id="to-stop"
                value={toStopId}
                onChange={setToStopId}
                disabled={stopsLoading}
                loading={stopsLoading}
                showCodePrefix
                placeholder="Any destination terminal"
                searchPlaceholder="Search terminal, city, or code…"
                options={destinationOptions}
              />
            </div>

            <div>
              <label htmlFor="date" className="label">
                Departure date
              </label>
              <div className="relative">
                <input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <button type="submit" className="btn-primary h-11 px-5 lg:w-auto">
              <IconSearch className="h-4 w-4" />
              <span>Find Trips</span>
            </button>
          </div>

          {/* 7-Day Quick Date Selector Strip */}
          <div className="flex items-center gap-2 overflow-x-auto border-t border-line bg-paper/70 px-4 py-2.5 sm:px-5">
            <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
              <IconCalendar className="h-3.5 w-3.5" />
              Quick Date
            </span>

            <button
              type="button"
              onClick={() => {
                setDate("");
                void runSearch({ from: fromStopId, to: toStopId, dateVal: "" });
              }}
              className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                date === ""
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
              }`}
            >
              All
            </button>

            {quickDates.map((item) => {
              const active = date === item.iso;
              return (
                <button
                  key={item.iso}
                  type="button"
                  onClick={() => handleQuickDate(item.iso)}
                  aria-pressed={active}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? "border-signal bg-signal text-white"
                      : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink"
                  }`}
                >
                  <span className="font-medium">{item.weekday}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {item.day} {item.month}
                  </span>
                </button>
              );
            })}
          </div>
        </form>
      </section>

      {/* Results Board */}
      <section className="mt-8" aria-label="Available departures">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">
              {hasSearched
                ? `${trips.length} ${trips.length === 1 ? "Departure" : "Departures"} Found`
                : "Scheduled Departures"}
            </h2>
            {hasDirectSegment && (
              <span className="rounded-md border border-teal-border bg-teal-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-dark">
                Direct seat selection ready
              </span>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-signal hover:text-signal-hover"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>

        {loadError && (
          <Alert className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void runSearch({ from: fromStopId, to: toStopId, dateVal: date })}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-urgent-border bg-surface px-2.5 py-1 text-xs font-semibold text-urgent-dark hover:bg-urgent-soft"
              >
                <IconRefresh className="h-3 w-3" />
                Retry
              </button>
            </div>
          </Alert>
        )}

        <div className="mt-4 space-y-3.5">
          {tripsLoading ? (
            <SkeletonGroup label="Loading departures" className="space-y-3.5">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </SkeletonGroup>
          ) : loadError ? null : trips.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
                <IconBus className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-ink">
                No departures match your route
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-secondary">
                Try another departure date or clear your terminal filters to inspect all scheduled coaches.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-ghost mt-5"
                >
                  Show all departures
                </button>
              )}
            </div>
          ) : (
            trips.map((trip) => {
              const targetHref =
                fromStopId && toStopId
                  ? `/trips/${trip.id}/seats?from_stop_id=${encodeURIComponent(fromStopId)}&to_stop_id=${encodeURIComponent(toStopId)}`
                  : `/trips/${trip.id}`;

              return (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  hasDirectSegment={hasDirectSegment}
                  onClick={() => router.push(targetHref)}
                />
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
