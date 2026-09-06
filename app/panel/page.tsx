"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api/admin";
import { stopsApi } from "@/lib/api/stops";
import { tripsApi } from "@/lib/api/trips";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { Booking } from "@/types";

interface Overview {
  bookings: Booking[];
  trips: number;
  buses: number;
  routes: number;
  stops: number;
}

function StatCard({
  label,
  value,
  href,
  accent,
}: {
  label: string;
  value: number;
  href: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`card p-4 transition-colors hover:border-line-strong hover:bg-surface-hover ${
        accent && value > 0 ? "border-amber-500/40" : ""
      }`}
    >
      <p className="text-sm text-fg-muted">{label}</p>
      <p
        className={`mt-1 text-3xl font-bold ${
          accent && value > 0 ? "text-amber-300" : "text-fg"
        }`}
      >
        {value}
      </p>
    </Link>
  );
}

export default function PanelOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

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
          trips: trips.length,
          buses: buses.length,
          routes: routes.length,
          stops: stops.length,
        });
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn't load the overview. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const pending = data?.bookings.filter((b) => b.status === "pending").length ?? 0;
  const recent = data?.bookings.slice(0, 5) ?? [];

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold text-fg">Overview</h1>
      <p className="mt-1 text-sm text-fg-muted">Everything running on TAYO right now.</p>

      {loadError && <Alert className="mt-6">{loadError}</Alert>}

      {loading ? (
        <SkeletonGroup
          label="Loading overview"
          className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </SkeletonGroup>
      ) : (
        data && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
              <StatCard
                label="Pending bookings"
                value={pending}
                href="/panel/bookings"
                accent
              />
              <StatCard
                label="Total bookings"
                value={data.bookings.length}
                href="/panel/bookings"
              />
              <StatCard label="Trips" value={data.trips} href="/panel/trips" />
              <StatCard label="Buses" value={data.buses} href="/panel/buses" />
              <StatCard label="Routes" value={data.routes} href="/panel/routes" />
              <StatCard label="Stops" value={data.stops} href="/panel/stops" />
            </div>

            <section className="mt-8">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-fg">Latest bookings</h2>
                <Link
                  href="/panel/bookings"
                  className="text-sm font-medium text-brand hover:text-brand-hover"
                >
                  View all →
                </Link>
              </div>

              <div className="card mt-3 divide-y divide-line">
                {recent.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-fg-muted">
                    No bookings yet.
                  </p>
                ) : (
                  recent.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex items-center justify-between gap-4 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">
                          {booking.user?.name ?? booking.user?.email ?? "Passenger"}
                        </p>
                        <p className="truncate text-xs text-fg-subtle">
                          {booking.trip?.route?.name ?? "Route"} · Seat{" "}
                          {booking.seat?.seat_number ?? "—"} ·{" "}
                          {formatDateTime(booking.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
