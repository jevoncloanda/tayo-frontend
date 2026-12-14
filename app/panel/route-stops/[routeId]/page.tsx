"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { stopsApi } from "@/lib/api/stops";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { deriveStationCode } from "@/lib/format";
import { PanelHeader } from "@/components/panel/Table";
import { VerticalRouteSpine } from "@/components/ui/RouteSpine";
import { Alert } from "@/components/ui/Alert";
import { Skeleton, SkeletonGroup } from "@/components/ui/Skeleton";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { IconArrowLeft, IconPlus } from "@/components/ui/Icons";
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
        if (!cancelled) setLoadError("Unable to load this route. Please refresh.");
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
        [
          ...prev,
          { stop_order: order, stop: { id: stop.id, name: stop.name, city: stop.city } },
        ].sort((a, b) => a.stop_order - b.stop_order)
      );
      setSelectedStopId("");
      setStopOrder(String(order + 1));
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "That stop or sequence position is already used on this route."
          : "Failed to append stop. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/panel/routes"
        className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
      >
        <IconArrowLeft className="h-4 w-4" />
        Back to Routes
      </Link>

      <div className="mt-2">
        <PanelHeader
          title={routeName || "Route Spine Editor"}
          description="Ordered corridor stops. Passengers board at any lower-order stop and alight at a higher-order stop."
        />
      </div>

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      {loading ? (
        <SkeletonGroup label="Loading route spine" className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </SkeletonGroup>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          {/* Left: Vertical Connected Route Spine */}
          <section className="rounded-2xl border border-line bg-surface p-6">
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-line pb-3.5">
              <h2 className="text-sm font-bold text-ink">Corridor Spine</h2>
              <span className="font-mono text-xs text-ink-caption tabular-nums">
                {routeStops.length} {routeStops.length === 1 ? "stop" : "stops"}
              </span>
            </div>

            {routeStops.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-paper/60 px-5 py-12 text-center">
                <p className="text-sm font-semibold text-ink">No stops sequenced yet</p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Add at least 2 terminals from the panel on the right to activate this corridor.
                </p>
              </div>
            ) : (
              <VerticalRouteSpine stops={routeStops} />
            )}
          </section>

          {/* Right: Append Stop Form */}
          <form
            onSubmit={handleAddStop}
            className="rounded-2xl border border-line bg-surface p-6 space-y-4"
            noValidate
          >
            <div>
              <h2 className="text-base font-bold text-ink">Assign Stop to Corridor</h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Choose a terminal and its numeric sequence order along the route.
              </p>
            </div>

            {formError && <Alert>{formError}</Alert>}

            <div>
              <label htmlFor="stop-select" className="label">
                Terminal
              </label>
              <SearchableSelect
                id="stop-select"
                value={selectedStopId}
                onChange={setSelectedStopId}
                disabled={availableStops.length === 0}
                showCodePrefix
                placeholder={
                  availableStops.length === 0
                    ? "All terminals already assigned"
                    : "Select a terminal"
                }
                searchPlaceholder="Search terminal, city, or code…"
                options={[
                  { value: "", label: "Select a terminal" },
                  ...availableStops.map((stop) => ({
                    value: stop.id,
                    label: stop.name,
                    subtitle: stop.city ?? undefined,
                    code: deriveStationCode(stop.name, stop.city),
                  })),
                ]}
              />
            </div>

            <div>
              <label htmlFor="stop-order" className="label">
                Sequence position
              </label>
              <input
                id="stop-order"
                type="number"
                min={1}
                value={stopOrder}
                onChange={(e) => setStopOrder(e.target.value)}
                className="input max-w-[140px] font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !selectedStopId || Number(stopOrder) < 1}
              className="btn-primary w-full"
            >
              <IconPlus className="h-4 w-4" />
              {isSubmitting ? "Adding stop…" : "Add stop to spine"}
            </button>

            {availableStops.length === 0 && (
              <p className="text-xs text-ink-secondary">
                Need another terminal?{" "}
                <Link href="/panel/stops" className="font-semibold text-signal hover:underline">
                  Create a new stop →
                </Link>
              </p>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
