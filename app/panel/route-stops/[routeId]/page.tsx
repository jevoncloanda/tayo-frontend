"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { stopsApi } from "@/lib/api/stops";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { PanelHeader } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import type { StopEntry, Stop } from "@/types";

export default function PanelRouteStopsPage() {
  const { routeId } = useParams<{ routeId: string }>();

  const [routeName, setRouteName] = useState("");
  const [routeStops, setRouteStops] = useState<StopEntry[]>([]);
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [selectedStopId, setSelectedStopId] = useState("");
  const [stopOrder, setStopOrder] = useState("1");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // GET /admin/routes carries each route's ordered stops, so the sequence no
    // longer has to be inferred from a trip that happens to use this route.
    Promise.all([adminApi.listRoutes(), stopsApi.list()])
      .then(([routes, stopList]) => {
        if (cancelled) return;

        const route = routes.find((r) => r.id === routeId);
        const assigned = [...(route?.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order);

        setRouteName(route?.name ?? "");
        setRouteStops(assigned);
        setStops(stopList);
        setStopOrder(String(assigned.reduce((max, e) => Math.max(max, e.stop_order), 0) + 1));

        if (!route) setLoadError("That route no longer exists.");
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn't load this route. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [routeId]);

  const availableStops = useMemo(
    () => stops.filter((stop) => !routeStops.some((e) => e.stop.id === stop.id)),
    [stops, routeStops]
  );

  async function handleAddStop(e: React.FormEvent) {
    e.preventDefault();

    const stop = stops.find((s) => s.id === selectedStopId);
    if (!stop) return;

    const order = Number(stopOrder);
    setFormError("");
    setIsSubmitting(true);

    try {
      await adminApi.addRouteStop({
        route_id: routeId,
        stop_id: stop.id,
        stop_order: order,
      });
      setRouteStops((prev) =>
        [...prev, { stop_order: order, stop: { id: stop.id, name: stop.name, city: stop.city } }]
          .sort((a, b) => a.stop_order - b.stop_order)
      );
      setSelectedStopId("");
      setStopOrder(String(order + 1));
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "That position or stop is already used on this route."
          : "Failed to add the stop. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/panel/routes"
        className="inline-flex min-h-11 items-center text-sm text-fg-muted hover:text-fg"
      >
        ← Back to routes
      </Link>

      <div className="mt-2">
        <PanelHeader
          title={routeName || "Route"}
          description="Stops run in ascending order. Passengers can board at any stop and alight at a later one."
        />
      </div>

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      {loading ? (
        <SkeletonGroup label="Loading route" className="card space-y-3 p-4">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </SkeletonGroup>
      ) : (
        <>
          <ol className="card divide-y divide-line">
            {routeStops.length === 0 ? (
              <li className="px-4 py-12 text-center text-sm text-fg-muted">
                No stops on this route yet. Add the first one below.
              </li>
            ) : (
              routeStops.map((entry) => (
                <li key={entry.stop.id} className="flex items-center gap-4 px-4 py-3">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full
                               bg-brand/15 text-xs font-bold text-brand"
                  >
                    {entry.stop_order}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{entry.stop.name}</p>
                    {entry.stop.city && (
                      <p className="truncate text-xs text-fg-subtle">{entry.stop.city}</p>
                    )}
                  </div>
                </li>
              ))
            )}
          </ol>

          <form onSubmit={handleAddStop} className="card mt-4 space-y-4 p-4" noValidate>
            <h2 className="text-sm font-semibold text-fg">Add a stop</h2>

            {formError && <Alert>{formError}</Alert>}

            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div>
                <label htmlFor="stop-select" className="label">
                  Stop
                </label>
                <select
                  id="stop-select"
                  value={selectedStopId}
                  onChange={(e) => setSelectedStopId(e.target.value)}
                  disabled={availableStops.length === 0}
                  className="input"
                >
                  <option value="">
                    {availableStops.length === 0
                      ? "Every stop is already on this route"
                      : "Select a stop"}
                  </option>
                  {availableStops.map((stop) => (
                    <option key={stop.id} value={stop.id}>
                      {stop.name}
                      {stop.city ? ` · ${stop.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:w-28">
                <label htmlFor="stop-order" className="label">
                  Position
                </label>
                <input
                  id="stop-order"
                  type="number"
                  min={1}
                  value={stopOrder}
                  onChange={(e) => setStopOrder(e.target.value)}
                  className="input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !selectedStopId || Number(stopOrder) < 1}
              className="btn-primary"
            >
              {isSubmitting ? "Adding…" : "Add stop"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
