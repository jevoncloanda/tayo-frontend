"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/booking/StatusBadge";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import type { Booking, BookingStatus } from "@/types";

type StatusFilter = "all" | BookingStatus;

const HEADERS = ["#", "Passenger", "Route", "Seat", "Segment", "Departure", "Status", "Actions"];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function PanelBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [status, setStatus] = useState<StatusFilter>("all");
  const [tripId, setTripId] = useState("");
  const [tripIdInput, setTripIdInput] = useState("");

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  const hasFilters = status !== "all" || tripId !== "";

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setBookings(
        await adminApi.listBookings({
          status: status === "all" ? undefined : status,
          trip_id: tripId || undefined,
        })
      );
    } catch {
      setBookings([]);
      setLoadError("Couldn't load bookings. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [status, tripId]);

  useEffect(() => {
    load();
  }, [load]);

  function clearFilters() {
    setStatus("all");
    setTripId("");
    setTripIdInput("");
  }

  async function updateStatus(id: string, next: BookingStatus) {
    setPendingId(id);
    setRowErrors((prev) => ({ ...prev, [id]: "" }));

    try {
      const updated = await adminApi.updateBooking(id, { status: next });
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: updated?.status ?? next } : b))
      );
    } catch {
      setRowErrors((prev) => ({ ...prev, [id]: "Couldn't update. Try again." }));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Bookings"
        description="Confirm or cancel passenger bookings across every trip."
      />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="status-filter" className="label">
            Status
          </label>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="input w-44"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="trip-filter" className="label">
            Trip ID
          </label>
          <input
            id="trip-filter"
            type="search"
            value={tripIdInput}
            onChange={(e) => setTripIdInput(e.target.value)}
            onBlur={() => setTripId(tripIdInput.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                setTripId(tripIdInput.trim());
              }
            }}
            placeholder="Paste a trip ID…"
            className="input w-64"
          />
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 px-2 text-sm font-medium text-brand hover:text-brand-hover"
          >
            Clear filters
          </button>
        )}
      </div>

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : bookings.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            {hasFilters ? "No bookings match these filters." : "No bookings yet."}
          </EmptyRow>
        ) : (
          bookings.map((booking, index) => {
            const busy = pendingId === booking.id;
            const error = rowErrors[booking.id];

            return (
              <Row key={booking.id}>
                <Cell muted>{index + 1}</Cell>
                <Cell nowrap>{booking.user?.name ?? booking.user?.email ?? "—"}</Cell>
                <Cell>{booking.trip?.route?.name ?? "—"}</Cell>
                <Cell muted>{booking.seat?.seat_number ?? "—"}</Cell>
                <Cell muted nowrap>
                  {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
                </Cell>
                <Cell muted nowrap>
                  {booking.trip ? formatDateTime(booking.trip.departure_time) : "—"}
                </Cell>
                <Cell>
                  <StatusBadge status={booking.status} />
                </Cell>
                <Cell>
                  <div className="flex items-center gap-2">
                    {booking.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(booking.id, "confirmed")}
                        disabled={busy}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3
                                   py-1.5 text-xs font-medium text-emerald-300 transition-colors
                                   hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Confirm
                      </button>
                    )}
                    {booking.status !== "cancelled" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(booking.id, "cancelled")}
                        disabled={busy}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5
                                   text-xs font-medium text-red-300 transition-colors
                                   hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    ) : (
                      <span className="text-fg-subtle">—</span>
                    )}
                  </div>
                  {error && (
                    <p role="alert" className="mt-1.5 text-xs text-red-300">
                      {error}
                    </p>
                  )}
                </Cell>
              </Row>
            );
          })
        )}
      </Table>
    </div>
  );
}
