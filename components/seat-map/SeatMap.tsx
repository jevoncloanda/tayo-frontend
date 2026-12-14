import { BusCabinMap } from "@/components/ui/BusCabinMap";
import type { BusInfo, SeatWithStatus } from "@/types";

interface SeatMapProps {
  seats: SeatWithStatus[];
  bus: BusInfo;
  selectedSeatId?: string;
  onSeatSelect?: (seat: SeatWithStatus) => void;
}

export function SeatMap({ seats, bus, selectedSeatId, onSeatSelect }: SeatMapProps) {
  return (
    <BusCabinMap
      seats={seats}
      bus={bus}
      selectedSeatId={selectedSeatId}
      onSeatSelect={onSeatSelect}
    />
  );
}
