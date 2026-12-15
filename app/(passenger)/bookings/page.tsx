"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { bookingsApi } from "@/lib/api/bookings";
import { errorStatus } from "@/lib/api/client";
import { BookingCard, BookingLedgerRow } from "@/components/booking/BookingCard";
import { Alert } from "@/components/ui/Alert";
import { CardSkeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { IconArrowRight, IconTicket } from "@/components/ui/Icons";
import type { Booking, BookingStatus } from "@/types";

type Tab = "all" | BookingStatus;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "transferred", label: "Transferred" },
  { value: "cancelled", label: "Cancelled" },
];

export default function BookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  useEffect(() => {
    let cancelled = false;

    bookingsApi
      .list()
      .then((res) => {
        if (!cancelled) setBookings(res);
      })
      .catch((err) => {
        if (cancelled) return;
        if (errorStatus(err) === 401) {
          router.replace("/login?next=%2Fbookings");
          return;
        }
        setLoadError("Unable to load your tickets. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  const counts = useMemo(() => {
    const map = new Map<Tab, number>([["all", bookings.length]]);
    for (const booking of bookings) {
      map.set(booking.status, (map.get(booking.status) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  const visibleBookings = useMemo(
    () => (tab === "all" ? bookings : bookings.filter((b) => b.status === tab)),
    [bookings, tab]
  );

  // Separate Upcoming Passes from Past & Cancelled Trips
  const { upcoming, history } = useMemo(() => {
    const now = Date.now();
    const upcomingList: Booking[] = [];
    const historyList: Booking[] = [];

    for (const b of visibleBookings) {
      const depTime = b.trip?.departure_time ? Date.parse(b.trip.departure_time) : Number.NaN;
      const isUpcoming =
        b.status !== "cancelled" &&
        b.status !== "transferred" &&
        (!Number.isFinite(depTime) || depTime >= now);
      if (isUpcoming) upcomingList.push(b);
      else historyList.push(b);
    }
    return { upcoming: upcomingList, history: historyList };
  }, [visibleBookings]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 pb-safe sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[-0.03em] text-ink">
            Ticket Wallet
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Active boarding passes for upcoming trips and your booking ledger.
          </p>
        </div>

        <Link href="/" className="btn-primary min-h-10 px-4 py-2 text-xs sm:text-sm">
          Book a Departure
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="mt-6 flex gap-1.5 overflow-x-auto border-b border-line" role="tablist">
        {TABS.map((t) => {
          const active = tab === t.value;
          const count = counts.get(t.value) ?? 0;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.value)}
              className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors ${
                active
                  ? "border-signal text-ink"
                  : "border-transparent text-ink-secondary hover:text-ink"
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  active ? "bg-signal-soft text-signal" : "bg-paper-muted text-ink-caption"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loadError && <Alert className="mt-5">{loadError}</Alert>}

      <div className="mt-6">
        {loading ? (
          <SkeletonGroup label="Loading tickets" className="space-y-3.5">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </SkeletonGroup>
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
              <IconTicket className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-bold text-ink">
              {tab === "all" ? "No boarding passes yet" : `No ${tab} bookings`}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {tab === "all"
                ? "Reserve a seat from the Departure Board to see your digital pass here."
                : "Switch tabs to inspect your other trips."}
            </p>
            {tab === "all" && (
              <Link href="/" className="btn-primary mt-5">
                Explore Departures
                <IconArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Upcoming Boarding Passes */}
            {upcoming.length > 0 && (
              <section aria-label="Upcoming passes">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Upcoming Passes ({upcoming.length})
                  </h2>
                </div>
                <div className="space-y-3.5">
                  {upcoming.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      onClick={() => router.push(`/bookings/${booking.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Past, Cancelled & Transferred Ledger */}
            {history.length > 0 && (
              <section aria-label="Past, cancelled, and transferred trips">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-[0.06em] text-ink-secondary">
                    Past & Transferred Trips ({history.length})
                  </h2>
                </div>
                <div className="overflow-hidden rounded-2xl border border-line bg-surface divide-y divide-line">
                  {history.map((booking) => (
                    <BookingLedgerRow
                      key={booking.id}
                      booking={booking}
                      onClick={() => router.push(`/bookings/${booking.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
