"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { deriveStationCode, formatDate } from "@/lib/format";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { IconArrowRight, IconPlus } from "@/components/ui/Icons";
import type { RouteDetail } from "@/types";

const HEADERS = ["Route Corridor", "Stop Sequence", "Created", ""];

export default function PanelRoutesPage() {
  const [routes, setRoutes] = useState<RouteDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [routeName, setRouteName] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listRoutes()
      .then((res) => {
        if (!cancelled) setRoutes(res);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Unable to load routes. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function closeDrawer() {
    setIsOpen(false);
    setRouteName("");
    setFormError("");
    setIsSubmitting(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const created = await adminApi.createRoute({ name: routeName.trim() });
      setRoutes((prev) => [{ ...created, stops: created.stops ?? [] }, ...prev]);
      closeDrawer();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "A route with this name already exists."
          : "Failed to create route. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Routes"
        description="Multi-stop intercity corridors. Manage stop ordering to enable segment-aware seat booking."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary min-h-10">
            <IconPlus className="h-4 w-4" />
            Create route
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : routes.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            No routes created yet. Create a corridor to begin assigning stops.
          </EmptyRow>
        ) : (
          routes.map((route) => {
            const stops = [...(route.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order);
            return (
              <Row key={route.id}>
                <Cell>
                  <p className="font-semibold text-ink">{route.name ?? "Unnamed route"}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-caption tabular-nums">
                    {stops.length} {stops.length === 1 ? "stop" : "stops"}
                  </p>
                </Cell>
                <Cell>
                  {stops.length === 0 ? (
                    <span className="rounded border border-hold-border bg-hold-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-hold-dark">
                      NO STOPS ASSIGNED
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {stops.map((entry, i) => (
                        <span key={entry.stop.id} className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded border border-line bg-paper px-2 py-0.5">
                            <span className="font-mono text-[10px] font-bold text-ink-caption">
                              {deriveStationCode(entry.stop.name, entry.stop.city)}
                            </span>
                            <span className="font-medium text-ink">{entry.stop.name}</span>
                          </span>
                          {i < stops.length - 1 && (
                            <span aria-hidden="true" className="text-signal font-bold">
                              →
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </Cell>
                <Cell mono muted nowrap>
                  {formatDate(route.created_at)}
                </Cell>
                <Cell nowrap align="right">
                  <Link
                    href={`/panel/route-stops/${route.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-signal hover:text-signal"
                  >
                    Route spine
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Cell>
              </Row>
            );
          })
        )}
      </Table>

      <SlideOverDrawer
        isOpen={isOpen}
        onClose={closeDrawer}
        title="Create Route Corridor"
        subtitle="Name the route first, then sequence its terminals on the route spine."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          <div>
            <label htmlFor="route-name" className="label">
              Route name
            </label>
            <input
              id="route-name"
              type="text"
              required
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="e.g. Jakarta – Bandung – Cirebon"
              className="input"
            />
            <p className="mt-1.5 text-xs text-ink-secondary">
              Next, open the route spine editor to sequence boarding and alighting stops.
            </p>
          </div>

          <div className="mt-2 flex gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={closeDrawer} className="btn-ghost flex-1">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || routeName.trim() === ""}
              className="btn-primary flex-1"
            >
              {isSubmitting ? "Creating…" : "Create route"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
