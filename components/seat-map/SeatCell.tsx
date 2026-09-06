import type { SeatWithStatus } from "@/types";

interface SeatCellProps {
  seat: SeatWithStatus;
  isSelected: boolean;
  onSelect?: (seat: SeatWithStatus) => void;
}

export function SeatCell({ seat, isSelected, onSelect }: SeatCellProps) {
  const booked = seat.status === "booked";

  const stateClasses = booked
    ? "border-line bg-ink-raised text-fg-subtle line-through cursor-not-allowed"
    : isSelected
      ? "border-brand bg-brand text-brand-ink shadow-[0_0_0_3px_var(--color-brand)]/30"
      : "border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400 hover:bg-emerald-500/20";

  return (
    <button
      type="button"
      disabled={booked}
      aria-pressed={booked ? undefined : isSelected}
      // The visible label is just the seat number, so state has to be spelled
      // out here — colour alone carries it otherwise.
      aria-label={`Seat ${seat.seat_number}, ${
        booked ? "unavailable" : isSelected ? "selected" : "available"
      }`}
      onClick={() => onSelect?.(seat)}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border
                  text-xs font-semibold transition-colors
                  focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand
                  ${stateClasses}`}
    >
      {seat.seat_number}
    </button>
  );
}
