"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resaleApi } from "@/lib/api/resale";
import { stopsApi } from "@/lib/api/stops";
import { errorStatus, isApiError } from "@/lib/api/client";
import {
  deriveStationCode,
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
  getQuickDates,
} from "@/lib/format";
import { TicketCard, TicketPerforation, TicketStripSplit } from "@/components/ui/TicketCard";
import { HorizontalRouteSpine } from "@/components/ui/RouteSpine";
import { SearchableSelect, type SelectOption } from "@/components/ui/SearchableSelect";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { CardSkeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import {
  IconAlertCircle,
  IconArrowRight,
  IconBus,
  IconRefresh,
  IconSwap,
  IconTicket,
  IconX,
} from "@/components/ui/Icons";
import type { ResaleListingDetail, Stop } from "@/types";

interface ClaimNotice {
  tone: "conflict" | "error";
  title: string;
  detail: string;
}

export default function MarketplacePage() {
  const router = useRouter();

  const [stops, setStops] = useState<Stop[]>([]);
  const [stopsLoading, setStopsLoading] = useState(true);
  const [originStopId, setOriginStopId] = useState("");
  const [destinationStopId, setDestinationStopId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [listings, setListings] = useState<ResaleListingDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Claim confirmation drawer state
  const [activeListing, setActiveListing] = useState<ResaleListingDetail | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimNotice, setClaimNotice] = useState<ClaimNotice | null>(null);
  const [pageNotice, setPageNotice] = useState<ClaimNotice | null>(null);

  const claimInFlightRef = useRef(false);
  const claimAttemptRef = useRef<{ listingId: string; key: string } | null>(null);

  const quickDates = useMemo(() => getQuickDates(7), []);

  useEffect(() => {
    let cancelled = false;
    stopsApi
      .list()
      .then((res) => {
        if (!cancelled) setStops(res);
      })
      .catch(() => {
        // Non-fatal: filters degrade gracefully if stops fail to load
      })
      .finally(() => {
        if (!cancelled) setStopsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopOptions = useMemo<SelectOption[]>(
    () =>
      stops.map((s) => ({
        value: s.id,
        label: s.name,
        subtitle: s.city,
        code: deriveStationCode(s.name, s.city),
      })),
    [stops]
  );

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await resaleApi.list({
        origin_stop_id: originStopId || undefined,
        destination_stop_id: destinationStopId || undefined,
        date: selectedDate || undefined,
      });
      setListings(res);
    } catch {
      setLoadError("Unable to load open resale listings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [originStopId, destinationStopId, selectedDate]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  function openClaimDrawer(listing: ResaleListingDetail) {
    setActiveListing(listing);
    setClaimNotice(null);
    setPageNotice(null);
    if (claimAttemptRef.current?.listingId !== listing.id) {
      claimAttemptRef.current = { listingId: listing.id, key: crypto.randomUUID() };
    }
  }

  function closeClaimDrawer() {
    if (claiming) return;
    setActiveListing(null);
    setClaimNotice(null);
  }

  async function handleConfirmClaim() {
    if (!activeListing || claimInFlightRef.current) return;
    claimInFlightRef.current = true;
    setClaiming(true);
    setClaimNotice(null);

    if (claimAttemptRef.current?.listingId !== activeListing.id) {
      claimAttemptRef.current = { listingId: activeListing.id, key: crypto.randomUUID() };
    }

    try {
      const created = await resaleApi.claim(activeListing.id, claimAttemptRef.current.key);
      claimAttemptRef.current = null;
      router.push(`/bookings/${created.id}?claimed=true`);
    } catch (err) {
      const status = errorStatus(err);
      if (status === 401) {
        router.push("/login?next=%2Fmarketplace");
        return;
      }
      if (status === 409 && isApiError(err) && err.message.includes("idempotency key")) {
        claimAttemptRef.current = { listingId: activeListing.id, key: crypto.randomUUID() };
        setClaimNotice({
          tone: "error",
          title: "Claim key refreshed",
          detail: "Your transfer request key reset. Click Confirm Transfer again to claim this seat.",
        });
      } else if (status === 409) {
        const seatNum = activeListing.seat.seat_number;
        claimAttemptRef.current = null;
        setActiveListing(null);
        setPageNotice({
          tone: "conflict",
          title: `Seat ${seatNum} is no longer available`,
          detail: "This seat was just claimed or removed by the seller. The marketplace has been refreshed.",
        });
        void fetchListings();
      } else if (status === 422 && isApiError(err) && err.code === "cannot_claim_own_listing") {
        setClaimNotice({
          tone: "error",
          title: "This is your own listing",
          detail: "You cannot claim a seat you listed. To keep it, cancel your listing from your boarding pass.",
        });
      } else {
        setClaimNotice({
          tone: "error",
          title: "Transfer could not be completed",
          detail: isApiError(err) ? err.message : "Something went wrong. Please try again.",
        });
      }
      claimInFlightRef.current = false;
      setClaiming(false);
    }
  }

  const hasFilters = Boolean(originStopId || destinationStopId || selectedDate);

  function clearFilters() {
    setOriginStopId("");
    setDestinationStopId("");
    setSelectedDate("");
  }

  function swapStops() {
    setOriginStopId(destinationStopId);
    setDestinationStopId(originStopId);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-safe sm:px-6">
      {/* High-Contrast Transit Header */}
      <section className="rounded-2xl border border-line bg-ink px-6 py-7 text-white sm:px-8 sm:py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-signal-border">
              <IconSwap className="h-3.5 w-3.5 text-signal" />
              Peer-to-Peer Oper Tiket · Face Value
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
              Seat Resale Marketplace
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-white/75">
              Claim verified seats listed by other passengers — instant atomic ownership transfer at
              original face value with zero markup.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/bookings"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15"
            >
              <IconTicket className="h-3.5 w-3.5" />
              List My Seat
            </Link>
            <button
              type="button"
              onClick={() => void fetchListings()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-transparent px-3 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Filter resale seats"
        className="mt-5 rounded-2xl border border-line bg-surface p-4 sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto] md:items-end">
          <div>
            <label htmlFor="market-origin" className="label">
              Origin Terminal
            </label>
            <SearchableSelect
              id="market-origin"
              value={originStopId}
              onChange={setOriginStopId}
              options={stopOptions}
              loading={stopsLoading}
              placeholder="All boarding terminals"
              searchPlaceholder="Search city or terminal…"
              showCodePrefix
            />
          </div>

          <button
            type="button"
            onClick={swapStops}
            aria-label="Swap origin and destination"
            disabled={!originStopId && !destinationStopId}
            className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-paper text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 md:inline-flex"
          >
            <IconSwap className="h-4 w-4" />
          </button>

          <div>
            <label htmlFor="market-destination" className="label">
              Destination Terminal
            </label>
            <SearchableSelect
              id="market-destination"
              value={destinationStopId}
              onChange={setDestinationStopId}
              options={stopOptions}
              loading={stopsLoading}
              placeholder="All destination terminals"
              searchPlaceholder="Search city or terminal…"
              showCodePrefix
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="btn-ghost min-h-11 px-3.5 text-xs"
            >
              <IconX className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>

        {/* Quick Date Strip */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedDate("")}
            className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
              selectedDate === ""
                ? "border-ink bg-ink text-white"
                : "border-line bg-paper text-ink-secondary hover:border-line-strong hover:text-ink"
            }`}
          >
            Any Date
          </button>
          {quickDates.map((d) => {
            const active = selectedDate === d.iso;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDate(active ? "" : d.iso)}
                className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                  active
                    ? "border-signal bg-signal text-white"
                    : "border-line bg-paper text-ink-secondary hover:border-line-strong hover:text-ink"
                }`}
              >
                <span className="font-semibold">{d.weekday}</span>{" "}
                <span className="opacity-85">
                  {d.day} {d.month}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Inline 409 Recovery Notice */}
      {pageNotice && (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-urgent-border bg-urgent-soft px-4 py-3.5 text-urgent-dark"
        >
          <div className="flex items-start gap-2.5">
            <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="text-sm font-bold">{pageNotice.title}</p>
              <p className="mt-0.5 text-xs opacity-90">{pageNotice.detail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPageNotice(null)}
            className="cursor-pointer rounded p-1 hover:bg-urgent/10"
            aria-label="Dismiss notice"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && <Alert className="mt-5">{loadError}</Alert>}

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-ink-secondary tabular-nums">
          {loading
            ? "Scanning live resale seats…"
            : `${listings.length} verified ${listings.length === 1 ? "seat" : "seats"} available`}
        </p>
      </div>

      {/* Listings Feed */}
      <div className="mt-3.5">
        {loading ? (
          <SkeletonGroup label="Loading resale marketplace" className="space-y-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </SkeletonGroup>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
              <IconSwap className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-bold text-ink">
              {hasFilters ? "No resale seats match your filters" : "No resale seats listed right now"}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
              {hasFilters
                ? "Try clearing your terminal or date filters to view all upcoming transfers."
                : "When a confirmed passenger lists their seat for face-value transfer, it appears here immediately."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {hasFilters && (
                <button type="button" onClick={clearFilters} className="btn-ghost">
                  Reset filters
                </button>
              )}
              <Link href="/" className="btn-primary">
                Browse Departure Board
                <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => {
              const fromCode = deriveStationCode(
                listing.origin_stop.name,
                listing.origin_stop.city
              );
              const toCode = deriveStationCode(
                listing.destination_stop.name,
                listing.destination_stop.city
              );

              return (
                <TicketCard
                  key={listing.id}
                  className="transition-colors hover:border-line-strong"
                >
                  <div className="flex flex-col md:flex-row">
                    {/* Left Strip: Route, Schedule, Spine */}
                    <div className="flex-1 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-signal bg-signal-soft px-2.5 py-0.5 font-mono text-xs font-bold tracking-tight text-signal tabular-nums">
                            Seat {listing.seat.seat_number} · RESALE
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary">
                            <IconBus className="h-3.5 w-3.5 text-ink-caption" />
                            {listing.bus.name}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-semibold text-ink-caption tabular-nums">
                          {formatShortDate(listing.trip.departure_time)}
                        </span>
                      </div>

                      {/* Station Codes + Schedule */}
                      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-2xl font-extrabold tracking-tight text-ink">
                            {fromCode}
                          </span>
                          <IconArrowRight className="h-4 w-4 text-signal" />
                          <span className="font-mono text-2xl font-extrabold tracking-tight text-ink">
                            {toCode}
                          </span>
                          {listing.trip.route.name && (
                            <span className="hidden text-sm font-medium text-ink-secondary sm:inline">
                              · {listing.trip.route.name}
                            </span>
                          )}
                        </div>

                        <div className="font-mono text-sm font-bold text-ink tabular-nums">
                          {formatTime(listing.trip.departure_time)}
                          <span className="mx-1.5 font-normal text-ink-muted">→</span>
                          {formatTime(listing.trip.arrival_time)}
                          <span className="ml-1 text-xs font-medium text-ink-caption">WIB</span>
                          <span className="ml-2 text-xs font-normal text-ink-caption">
                            ({formatDuration(listing.trip.departure_time, listing.trip.arrival_time)})
                          </span>
                        </div>
                      </div>

                      {/* Horizontal Route Spine */}
                      <div className="mt-4">
                        <HorizontalRouteSpine
                          fromLabel={listing.origin_stop.name}
                          fromCity={listing.origin_stop.city}
                          toLabel={listing.destination_stop.name}
                          toCity={listing.destination_stop.city}
                        />
                      </div>
                    </div>

                    <TicketStripSplit />

                    {/* Right Stub: Face-Value Fare & Claim CTA */}
                    <div className="flex items-center justify-between gap-4 p-5 md:w-56 md:flex-col md:items-stretch md:justify-between">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                          Face-Value Fare
                        </p>
                        <p className="mt-0.5 font-mono text-xl font-extrabold text-ink tabular-nums">
                          {formatPrice(listing.asking_price)}
                        </p>
                        <p className="mt-1 hidden text-[11px] text-teal-dark md:block">
                          Instant confirmed pass
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openClaimDrawer(listing)}
                        className="btn-primary shrink-0 px-4 text-xs sm:text-sm md:w-full"
                      >
                        Claim Seat
                        <IconArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </TicketCard>
              );
            })}
          </div>
        )}
      </div>

      {/* Claim Confirmation Drawer */}
      <SlideOverDrawer
        isOpen={Boolean(activeListing)}
        onClose={closeClaimDrawer}
        title="Confirm Resale Transfer"
        subtitle="Atomic face-value seat ownership transfer"
        footer={
          activeListing && (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={closeClaimDrawer}
                disabled={claiming}
                className="btn-ghost sm:flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClaim}
                disabled={claiming}
                className="btn-primary sm:flex-[1.5]"
              >
                {claiming
                  ? "Transferring seat…"
                  : `Claim Seat ${activeListing.seat.seat_number} · ${formatPrice(activeListing.asking_price)}`}
              </button>
            </div>
          )
        }
      >
        {activeListing && (
          <div className="space-y-5">
            {claimNotice && (
              <div
                role="alert"
                className="rounded-xl border border-urgent-border bg-urgent-soft p-4 text-urgent-dark"
              >
                <div className="flex items-start gap-2.5">
                  <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="text-sm font-bold">{claimNotice.title}</p>
                    <p className="mt-0.5 text-xs opacity-90">{claimNotice.detail}</p>
                  </div>
                </div>
              </div>
            )}

            <TicketCard notchBg="#FFFFFF">
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    {activeListing.trip.route.name ?? "Intercity Route"}
                  </span>
                  <StatusBadge status="listed" />
                </div>

                <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-line bg-paper/70 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-mono text-2xl font-extrabold text-ink">
                      {deriveStationCode(
                        activeListing.origin_stop.name,
                        activeListing.origin_stop.city
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {activeListing.origin_stop.name}
                    </p>
                  </div>
                  <IconArrowRight className="h-4 w-4 text-signal" />
                  <div className="min-w-0 text-right">
                    <p className="font-mono text-2xl font-extrabold text-ink">
                      {deriveStationCode(
                        activeListing.destination_stop.name,
                        activeListing.destination_stop.city
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {activeListing.destination_stop.name}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg border border-line bg-paper/40 px-3 py-2">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Departure
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs font-bold text-ink tabular-nums">
                      {formatShortDate(activeListing.trip.departure_time)} ·{" "}
                      {formatTime(activeListing.trip.departure_time)} WIB
                    </dd>
                  </div>
                  <div className="rounded-lg border border-line bg-paper/40 px-3 py-2">
                    <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink-caption">
                      Seat
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-signal tabular-nums">
                      {activeListing.seat.seat_number} · {activeListing.bus.name}
                    </dd>
                  </div>
                </dl>
              </div>

              <TicketPerforation />

              <div className="flex items-baseline justify-between px-5 py-4">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-secondary">
                  Face-Value Transfer
                </span>
                <span className="font-mono text-xl font-extrabold text-ink tabular-nums">
                  {formatPrice(activeListing.asking_price)}
                </span>
              </div>
            </TicketCard>

            <div className="rounded-xl border border-teal-border bg-teal-soft px-4 py-3 text-xs leading-relaxed text-teal-dark">
              <strong className="font-semibold">Instant atomic transfer:</strong> Claiming this seat
              immediately issues a new <span className="font-mono font-semibold">CONFIRMED</span>{" "}
              boarding pass in your Ticket Wallet and marks the seller&apos;s previous pass as{" "}
              <span className="font-mono font-semibold">TRANSFERRED</span>.
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
