import {
  deriveStationCode,
  formatBookingCode,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TicketCard, TicketStripSplit } from "@/components/ui/TicketCard";
import { IconArrowRight, IconChevronRight } from "@/components/ui/Icons";
import type { Booking } from "@/types";

interface BookingCardProps {
  booking: Booking;
  onClick: () => void;
}

/** Boarding-pass wallet card for upcoming trips. */
export function BookingCard({ booking, onClick }: BookingCardProps) {
  const fromCode = deriveStationCode(booking.from_stop?.name, booking.from_stop?.city);
  const toCode = deriveStationCode(booking.to_stop?.name, booking.to_stop?.city);

  return (
    <TicketCard className="transition-colors hover:border-line-strong">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full cursor-pointer flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal md:flex-row"
      >
        <div className="flex-1 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-ink-caption tabular-nums">
              {formatBookingCode(booking.id)}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {booking.resale?.status === "open" && <StatusBadge status="listed" />}
              <StatusBadge status={booking.status} />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <span className="font-mono text-xl font-extrabold text-ink">{fromCode}</span>
            <IconArrowRight className="h-4 w-4 shrink-0 text-signal" />
            <span className="font-mono text-xl font-extrabold text-ink">{toCode}</span>
            <span className="hidden text-sm font-medium text-ink-secondary sm:inline truncate">
              {booking.trip?.route?.name ?? "Route"}
            </span>
          </div>

          <p className="mt-1 truncate text-xs text-ink-secondary">
            {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-ink-caption tabular-nums">
            {booking.trip?.departure_time && (
              <span>
                {formatShortDate(booking.trip.departure_time)} ·{" "}
                {formatTime(booking.trip.departure_time)} WIB
              </span>
            )}
            {booking.trip && <span>{formatPrice(booking.trip.price)}</span>}
          </div>
        </div>

        <TicketStripSplit />

        <div className="flex items-center justify-between gap-4 px-5 py-3.5 md:w-44 md:flex-col md:items-start md:justify-center">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
              Seat
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold text-ink tabular-nums">
              {booking.seat?.seat_number ?? "—"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-signal">
            Open pass
            <IconChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </button>
    </TicketCard>
  );
}

/** Compact ledger row for past or cancelled bookings. */
export function BookingLedgerRow({ booking, onClick }: BookingCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-paper/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-signal"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink-caption tabular-nums">
            {formatBookingCode(booking.id)}
          </span>
          <span className="truncate text-sm font-semibold text-ink">
            {booking.trip?.route?.name ?? "Route"}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-secondary">
          {booking.from_stop?.name ?? "—"} → {booking.to_stop?.name ?? "—"}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3 sm:gap-4">
        <span className="hidden font-mono text-xs text-ink-caption tabular-nums sm:inline">
          {booking.trip ? `${formatShortDate(booking.trip.departure_time)} · ${formatTime(booking.trip.departure_time)}` : "—"}
        </span>
        <span className="rounded border border-line bg-paper px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
          {booking.seat?.seat_number ?? "—"}
        </span>
        <StatusBadge status={booking.status} />
        <IconChevronRight className="h-4 w-4 text-ink-muted" />
      </div>
    </button>
  );
}
