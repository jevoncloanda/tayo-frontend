import {
  formatDuration,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { HorizontalRouteSpine } from "@/components/ui/RouteSpine";
import { TicketCard, TicketStripSplit } from "@/components/ui/TicketCard";
import { IconArrowRight, IconBus } from "@/components/ui/Icons";
import type { TripSummary } from "@/types";

interface TripCardProps {
  trip: TripSummary;
  /** True when user searched with both origin & destination stops, enabling direct seat selection. */
  hasDirectSegment?: boolean;
  onClick: () => void;
}

export function TripCard({ trip, hasDirectSegment = false, onClick }: TripCardProps) {
  const layoutLabel = `${trip.bus.columns_left}-${trip.bus.columns_right}`;

  return (
    <TicketCard className="group transition-colors hover:border-line-strong">
      <div className="flex flex-col md:flex-row">
        {/* Main Boarding Strip */}
        <div className="flex-1 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="truncate text-sm font-bold tracking-tight text-ink">
                {trip.route.name ?? "Intercity Route"}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line bg-paper px-2 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                <IconBus className="h-3 w-3 text-ink-caption" />
                {trip.bus.name}
              </span>
            </div>

            <span className="font-mono text-xs text-ink-caption tabular-nums">
              {formatShortDate(trip.departure_time)}
            </span>
          </div>

          {/* Monospace Departure → Arrival Time Band */}
          <div className="mt-4 flex items-center gap-3 sm:gap-5">
            <div className="shrink-0">
              <p className="font-mono text-2xl font-bold leading-none tracking-tight text-ink tabular-nums sm:text-[26px]">
                {formatTime(trip.departure_time)}
              </p>
              <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                Dep · WIB
              </p>
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-center">
              <span className="rounded-full border border-line bg-paper px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary tabular-nums">
                {formatDuration(trip.departure_time, trip.arrival_time)}
              </span>
              <div className="mt-2 w-full">
                <HorizontalRouteSpine
                  fromLabel={trip.from_stop?.name}
                  fromCity={trip.from_stop?.city}
                  toLabel={trip.to_stop?.name}
                  toCity={trip.to_stop?.city}
                  routeFallback={trip.route.name ?? undefined}
                />
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="font-mono text-2xl font-bold leading-none tracking-tight text-ink tabular-nums sm:text-[26px]">
                {formatTime(trip.arrival_time)}
              </p>
              <p className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                Arr · WIB
              </p>
            </div>
          </div>

          {/* Coach Specs Footer */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
            <span className="font-mono text-[11px] tabular-nums">
              {trip.bus.total_seats} seats · {layoutLabel} cabin
            </span>
            {trip.from_stop && trip.to_stop && (
              <span className="text-ink-caption">
                Segment: {trip.from_stop.name} → {trip.to_stop.name}
              </span>
            )}
          </div>
        </div>

        {/* Perforated Stub Divider */}
        <TicketStripSplit />

        {/* Right Fare & Action Stub */}
        <div className="flex flex-row items-center justify-between gap-4 px-5 py-4 md:w-52 md:flex-col md:items-stretch md:justify-between md:p-6">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
              Fare / Seat
            </p>
            <p className="mt-1 font-mono text-xl font-bold tracking-tight text-ink tabular-nums">
              {formatPrice(trip.price)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClick}
            className="btn-primary shrink-0 px-4 py-2.5 text-sm md:w-full"
          >
            <span>{hasDirectSegment ? "Select Seat" : "Choose Stops"}</span>
            <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </TicketCard>
  );
}
