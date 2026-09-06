"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { AdminModal } from "@/components/panel/AdminModal";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import type { RouteDetail } from "@/types";

const HEADERS = ["Name", "Stops", "Created", ""];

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
        if (!cancelled) setLoadError("Couldn't load routes. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function closeModal() {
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
      // A new route has no stops yet; normalise so the table doesn't have to
      // guard against a missing array.
      setRoutes((prev) => [{ ...created, stops: created.stops ?? [] }, ...prev]);
      closeModal();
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
    <div className="mx-auto max-w-5xl">
      <PanelHeader
        title="Routes"
        description="A route is an ordered list of stops. Trips run along a route."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary">
            + Create route
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : routes.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>No routes yet — create the first one.</EmptyRow>
        ) : (
          routes.map((route) => {
            const stops = [...(route.stops ?? [])].sort((a, b) => a.stop_order - b.stop_order);
            return (
              <Row key={route.id}>
                <Cell>{route.name ?? "Unnamed route"}</Cell>
                <Cell muted>
                  {stops.length === 0 ? (
                    <span className="text-amber-300">No stops yet</span>
                  ) : (
                    <span className="flex flex-wrap items-center gap-1">
                      {stops.map((entry, i) => (
                        <span key={entry.stop.id} className="whitespace-nowrap">
                          {entry.stop.name}
                          {i < stops.length - 1 && (
                            <span aria-hidden="true" className="text-fg-subtle"> → </span>
                          )}
                        </span>
                      ))}
                    </span>
                  )}
                </Cell>
                <Cell muted nowrap>
                  {formatDate(route.created_at)}
                </Cell>
                <Cell nowrap>
                  <Link
                    href={`/panel/route-stops/${route.id}`}
                    className="font-medium text-brand hover:text-brand-hover"
                  >
                    Manage stops →
                  </Link>
                </Cell>
              </Row>
            );
          })
        )}
      </Table>

      <AdminModal isOpen={isOpen} onClose={closeModal} title="Create route">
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
              placeholder="e.g. Jakarta - Bandung"
              className="input"
            />
            <p className="mt-1.5 text-xs text-fg-subtle">
              You&apos;ll add the stop sequence next, from the route&apos;s Manage stops page.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || routeName.trim() === ""}
            className="btn-primary w-full"
          >
            {isSubmitting ? "Creating…" : "Create route"}
          </button>
        </form>
      </AdminModal>
    </div>
  );
}
