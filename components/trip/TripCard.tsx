import { formatDateTime, formatDuration, formatPrice, formatTime } from "@/lib/format";
import type { TripSummary } from "@/types";

interface TripCardProps {
  trip: TripSummary;
  onClick: () => void;
}

export function TripCard({ trip, onClick }: TripCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card w-full cursor-pointer p-4 text-left transition-colors
                 hover:border-line-strong hover:bg-surface-hover
                 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-fg">{trip.route.name ?? "Route"}</p>
          <p className="mt-0.5 truncate text-sm text-fg-subtle">{trip.bus.name}</p>
        </div>
        <span aria-hidden="true" className="text-2xl leading-none text-fg-subtle">
          ›
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 text-sm">
        <span className="font-semibold text-fg">{formatTime(trip.departure_time)}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span className="text-xs text-fg-subtle">
          {formatDuration(trip.departure_time, trip.arrival_time)}
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span className="font-semibold text-fg">{formatTime(trip.arrival_time)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <span className="text-xs text-fg-muted">{formatDateTime(trip.departure_time)}</span>
        <span className="font-bold text-brand">{formatPrice(trip.price)}</span>
      </div>
    </button>
  );
}
