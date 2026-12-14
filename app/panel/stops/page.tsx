"use client";

import { useEffect, useMemo, useState } from "react";
import { stopsApi } from "@/lib/api/stops";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { deriveStationCode, formatDate } from "@/lib/format";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { IconPlus, IconSearch } from "@/components/ui/Icons";
import type { Stop } from "@/types";

const HEADERS = ["Code", "Terminal Name", "City", "Created"];

export default function PanelStopsPage() {
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    stopsApi
      .list()
      .then((res) => {
        if (!cancelled) setStops(res);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Unable to load stops directory. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleStops = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return stops;
    return stops.filter(
      (s) =>
        s.name.toLowerCase().includes(needle) ||
        (s.city ?? "").toLowerCase().includes(needle) ||
        deriveStationCode(s.name, s.city).toLowerCase().includes(needle)
    );
  }, [stops, query]);

  function closeDrawer() {
    setIsOpen(false);
    setName("");
    setCity("");
    setFormError("");
    setIsSubmitting(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const created = await adminApi.createStop({ name: name.trim(), city: city.trim() });
      setStops((prev) => [created, ...prev]);
      closeDrawer();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "A stop with this name and city already exists."
          : "Failed to create stop. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Terminals & Stops"
        description="Physical boarding and alighting points shared across your route network."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary min-h-10">
            <IconPlus className="h-4 w-4" />
            Create stop
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      {stops.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-xs">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-caption" />
            <label htmlFor="stop-search" className="sr-only">
              Search terminals
            </label>
            <input
              id="stop-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search terminal, city, or code…"
              className="input min-h-10 pl-9 text-sm"
            />
          </div>
          <span className="font-mono text-xs text-ink-caption tabular-nums">
            {visibleStops.length} / {stops.length} terminals
          </span>
        </div>
      )}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : visibleStops.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            {query ? `No stops match "${query}".` : "No stops yet — create the first terminal."}
          </EmptyRow>
        ) : (
          visibleStops.map((stop) => (
            <Row key={stop.id}>
              <Cell mono nowrap>
                <span className="rounded bg-paper-muted px-2 py-0.5 font-bold tracking-wider text-ink">
                  {deriveStationCode(stop.name, stop.city)}
                </span>
              </Cell>
              <Cell>
                <span className="font-semibold text-ink">{stop.name}</span>
              </Cell>
              <Cell muted>{stop.city ?? "—"}</Cell>
              <Cell mono muted nowrap>
                {formatDate(stop.created_at)}
              </Cell>
            </Row>
          ))
        )}
      </Table>

      <SlideOverDrawer
        isOpen={isOpen}
        onClose={closeDrawer}
        title="Create Terminal / Stop"
        subtitle="Register a boarding point for use in route corridors."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          <div>
            <label htmlFor="stop-name" className="label">
              Terminal / stop name
            </label>
            <input
              id="stop-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Terminal Kampung Rambutan"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="stop-city" className="label">
              City
            </label>
            <input
              id="stop-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Jakarta"
              className="input"
            />
          </div>

          {(name.trim() || city.trim()) && (
            <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
              <span className="text-xs font-medium text-ink-secondary">
                Wayfinding badge preview
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="rounded bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink border border-line">
                  {deriveStationCode(name, city)}
                </span>
                <span className="text-sm font-semibold text-ink">
                  {name.trim() || "Terminal"}
                </span>
              </span>
            </div>
          )}

          <div className="mt-2 flex gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={closeDrawer} className="btn-ghost flex-1">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !city.trim()}
              className="btn-primary flex-1"
            >
              {isSubmitting ? "Creating…" : "Create stop"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>
    </div>
  );
}
