import { formatDateTime } from "@/lib/format";
import type { Booking } from "@/types";
import { StatusBadge } from "./StatusBadge";

interface BookingCardProps {
  booking: Booking;
  onClick: () => void;
}

export function BookingCard({ booking, onClick }: BookingCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card flex w-full cursor-pointer items-center justify-between gap-4 p-4
                 text-left transition-colors hover:border-line-strong hover:bg-surface-hover
                 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-semibold text-fg">
            {booking.trip?.route?.name ?? "Route"}
          </p>
          <StatusBadge status={booking.status} />
        </div>
        <p className="mt-1 truncate text-sm text-fg-muted">
          {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-subtle">
          <span>Seat {booking.seat?.seat_number ?? "—"}</span>
          {booking.trip?.departure_time && (
            <span>{formatDateTime(booking.trip.departure_time)}</span>
          )}
        </div>
      </div>
      <span aria-hidden="true" className="text-2xl leading-none text-fg-subtle">
        ›
      </span>
    </button>
  );
}
