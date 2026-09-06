import type { BusInfo, SeatWithStatus } from "@/types";
import { SeatRow } from "./SeatRow";

interface SeatMapProps {
  seats: SeatWithStatus[];
  bus: BusInfo;
  selectedSeatId?: string;
  onSeatSelect?: (seat: SeatWithStatus) => void;
}

export function SeatMap({ seats, bus, selectedSeatId, onSeatSelect }: SeatMapProps) {
  const rows = new Map<string, SeatWithStatus[]>();
  for (const seat of seats) {
    // A seat with no row still has to be reachable, so it lands in a shared
    // bucket rather than being dropped from the map.
    const key = seat.seat_row ?? "?";
    const bucket = rows.get(key);
    if (bucket) bucket.push(seat);
    else rows.set(key, [seat]);
  }

  const sortedRowLabels = [...rows.keys()].sort();

  return (
    <div className="inline-flex flex-col gap-2 rounded-2xl border border-line bg-ink-raised p-4">
      <div className="mb-1 flex items-center gap-2 text-xs text-fg-subtle">
        <span aria-hidden="true">🚍</span> Front of bus
      </div>
      {sortedRowLabels.map((row) => (
        <SeatRow
          key={row}
          row={row}
          seats={rows.get(row) ?? []}
          columnsLeft={bus.columns_left}
          selectedSeatId={selectedSeatId}
          onSeatSelect={onSeatSelect}
        />
      ))}
    </div>
  );
}
