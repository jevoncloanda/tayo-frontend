"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { bookingsApi } from "@/lib/api/bookings";
import { errorStatus } from "@/lib/api/client";
import { BookingCard } from "@/components/booking/BookingCard";
import { Alert } from "@/components/ui/Alert";
import { CardSkeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { Booking, BookingStatus } from "@/types";

type Tab = "all" | BookingStatus;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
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
        setLoadError("Couldn't load your bookings. Please try again.");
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

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-safe">
      <h1 className="text-2xl font-bold text-fg">My bookings</h1>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {TABS.map((t) => {
          const active = tab === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.value)}
              className={`min-h-11 shrink-0 border-b-2 px-4 text-sm font-medium transition-colors ${
                active
                  ? "border-brand text-brand"
                  : "border-transparent text-fg-muted hover:text-fg"
              }`}
            >
              {t.label}
              {(counts.get(t.value) ?? 0) > 0 && (
                <span className="ml-1.5 text-xs text-fg-subtle">{counts.get(t.value)}</span>
              )}
            </button>
          );
        })}
      </div>

      {loadError && <Alert className="mt-4">{loadError}</Alert>}

      <div className="mt-4 space-y-3">
        {loading ? (
          <SkeletonGroup label="Loading bookings" className="space-y-3">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </SkeletonGroup>
        ) : visibleBookings.length === 0 ? (
          <div className="card px-4 py-12 text-center">
            <p className="text-4xl">🎫</p>
            {tab === "all" ? (
              <p className="mt-3 text-sm text-fg-muted">
                You haven&apos;t booked a trip yet.{" "}
                <Link href="/" className="font-medium text-brand hover:text-brand-hover">
                  Find one →
                </Link>
              </p>
            ) : (
              <p className="mt-3 text-sm text-fg-muted">No {tab} bookings.</p>
            )}
          </div>
        ) : (
          visibleBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onClick={() => router.push(`/bookings/${booking.id}`)}
            />
          ))
        )}
      </div>
    </div>
  );
}
