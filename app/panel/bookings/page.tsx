"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi } from "@/lib/api/admin";
import { formatBookingCode, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { IconCheck, IconSearch, IconX } from "@/components/ui/Icons";
import type { Booking, BookingStatus } from "@/types";

type StatusFilter = "all" | BookingStatus;

const HEADERS = ["Code", "Passenger", "Route", "Seat", "Segment", "Departure", "Status", "Actions"];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "transferred", label: "Transferred" },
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
      setLoadError("Unable to load bookings ledger. Please refresh.");
    } finally {
      setLoading(false);
    }
  }, [status, tripId]);

  useEffect(() => {
    void load();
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
        prev.map((b) =>
          b.id === id
            ? { ...b, status: updated?.status ?? next, resale: updated?.resale ?? b.resale }
            : b
        )
      );
    } catch {
      setRowErrors((prev) => ({ ...prev, [id]: "Update failed. Try again." }));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Bookings Ledger"
        description="Confirm pending tickets or release seats across every active trip."
      />

      {/* Compact Operational Filter Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-line bg-surface p-1" role="group" aria-label="Filter by status">
          {STATUS_OPTIONS.map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatus(option.value)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "text-ink-secondary hover:bg-paper hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-caption" />
            <label htmlFor="trip-filter" className="sr-only">
              Filter by Trip ID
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
              placeholder="Filter by trip UUID…"
              className="input min-h-9 w-64 py-1.5 pl-9 font-mono text-xs"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer px-2 text-xs font-semibold text-signal hover:text-signal-hover"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : bookings.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            {hasFilters ? "No bookings match these filters." : "No bookings recorded yet."}
          </EmptyRow>
        ) : (
          bookings.map((booking) => {
            const busy = pendingId === booking.id;
            const error = rowErrors[booking.id];

            return (
              <Row key={booking.id}>
                <Cell mono muted nowrap>
                  {formatBookingCode(booking.id)}
                </Cell>
                <Cell nowrap>
                  <p className="font-semibold text-ink">
                    {booking.user?.name ?? booking.user?.email ?? "—"}
                  </p>
                  {booking.user?.name && booking.user?.email && (
                    <p className="font-mono text-[11px] text-ink-caption">{booking.user.email}</p>
                  )}
                </Cell>
                <Cell>
                  {booking.trip ? (
                    <Link
                      href={`/panel/trips/${booking.trip.id}`}
                      className="font-medium text-ink hover:text-signal"
                    >
                      {booking.trip.route?.name ?? "Route"}
                    </Link>
                  ) : (
                    "—"
                  )}
                </Cell>
                <Cell mono nowrap>
                  <span className="rounded border border-line bg-paper px-2 py-0.5 font-bold text-ink">
                    {booking.seat?.seat_number ?? "—"}
                  </span>
                </Cell>
                <Cell muted nowrap>
                  {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
                </Cell>
                <Cell mono muted nowrap>
                  {booking.trip ? formatDateTime(booking.trip.departure_time) : "—"}
                </Cell>
                <Cell nowrap>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={booking.status} />
                    {booking.status === "confirmed" && booking.resale?.status === "open" && (
                      <StatusBadge status="listed" />
                    )}
                  </div>
                </Cell>
                <Cell nowrap>
                  <div className="flex items-center gap-1.5">
                    {booking.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(booking.id, "confirmed")}
                        disabled={busy}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-confirmed-border bg-confirmed-soft px-2.5 py-1 text-xs font-semibold text-confirmed transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <IconCheck className="h-3.5 w-3.5" />
                        Confirm
                      </button>
                    )}
                    {booking.status !== "cancelled" && booking.status !== "transferred" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(booking.id, "cancelled")}
                        disabled={busy}
                        className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-md border border-urgent-border bg-urgent-soft px-2.5 py-1 text-xs font-semibold text-urgent-dark transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <IconX className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    ) : (
                      <span className="font-mono text-xs text-ink-muted">—</span>
                    )}
                  </div>
                  {error && (
                    <p role="alert" className="mt-1 text-xs text-urgent-dark">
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
