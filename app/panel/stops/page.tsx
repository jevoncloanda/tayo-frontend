"use client";

import { useEffect, useMemo, useState } from "react";
import { stopsApi } from "@/lib/api/stops";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { AdminModal } from "@/components/panel/AdminModal";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import type { Stop } from "@/types";

const HEADERS = ["Name", "City", "Created"];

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
        if (!cancelled) setLoadError("Couldn't load stops. Please refresh.");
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
        s.name.toLowerCase().includes(needle) || (s.city ?? "").toLowerCase().includes(needle)
    );
  }, [stops, query]);

  function closeModal() {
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
      closeModal();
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
    <div className="mx-auto max-w-5xl">
      <PanelHeader
        title="Stops"
        description="Physical pick-up and drop-off points. Routes are built from these."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary">
            + Create stop
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      {stops.length > 0 && (
        <div className="mb-4">
          <label htmlFor="stop-search" className="sr-only">
            Search stops
          </label>
          <input
            id="stop-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or city…"
            className="input max-w-xs"
          />
        </div>
      )}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : visibleStops.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            {query ? `No stops match "${query}".` : "No stops yet — create the first one."}
          </EmptyRow>
        ) : (
          visibleStops.map((stop) => (
            <Row key={stop.id}>
              <Cell>{stop.name}</Cell>
              <Cell muted>{stop.city ?? "—"}</Cell>
              <Cell muted nowrap>
                {formatDate(stop.created_at)}
              </Cell>
            </Row>
          ))
        )}
      </Table>

      <AdminModal isOpen={isOpen} onClose={closeModal} title="Create stop">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          <div>
            <label htmlFor="stop-name" className="label">
              Stop name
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

          <button
            type="submit"
            disabled={isSubmitting || !name.trim() || !city.trim()}
            className="btn-primary w-full"
          >
            {isSubmitting ? "Creating…" : "Create stop"}
          </button>
        </form>
      </AdminModal>
    </div>
  );
}
