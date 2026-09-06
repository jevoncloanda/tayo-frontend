import type { SeatWithStatus } from "@/types";
import { SeatCell } from "./SeatCell";

interface SeatRowProps {
  row: string;
  seats: SeatWithStatus[];
  columnsLeft: number;
  selectedSeatId?: string;
  onSeatSelect?: (seat: SeatWithStatus) => void;
}

export function SeatRow({
  row,
  seats,
  columnsLeft,
  selectedSeatId,
  onSeatSelect,
}: SeatRowProps) {
  const sortedSeats = [...seats].sort((a, b) => (a.seat_column ?? 0) - (b.seat_column ?? 0));

  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="w-5 text-xs font-medium text-fg-subtle">
        {row}
      </span>
      {sortedSeats.map((seat) => (
        <div key={seat.id} className="flex items-center gap-2">
          {/* Aisle gap. columns_left comes from the bus payload; when it is
              missing or zero no gap is drawn rather than one at the far left. */}
          {columnsLeft > 0 && seat.seat_column === columnsLeft + 1 && (
            <div aria-hidden="true" className="w-6" />
          )}
          <SeatCell
            seat={seat}
            isSelected={seat.id === selectedSeatId}
            onSelect={onSeatSelect}
          />
        </div>
      ))}
    </div>
  );
}
