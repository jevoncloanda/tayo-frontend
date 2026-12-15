"use client";

import type { BusInfo, SeatWithStatus } from "@/types";
import { IconSteeringWheel } from "./Icons";

export type VisualSeatState =
  | "available"
  | "reusable"
  | "resale"
  | "selected"
  | "held"
  | "urgent"
  | "booked";

export interface BusCabinMapProps {
  seats: SeatWithStatus[];
  bus: Pick<BusInfo, "name" | "columns_left" | "columns_right" | "total_seats">;
  /** Seat currently selected or held by the user (or inspected by admin). */
  selectedSeatId?: string | null;
  /** Whether the selected seat has an active server hold. */
  isHeld?: boolean;
  /** Whether the active hold has <60s remaining (turns Hold Amber -> Urgent Red). */
  isHoldUrgent?: boolean;
  /**
   * Set of seat IDs that are available for the passenger's chosen segment
   * but occupied on another leg of the route (rendered in Transit Teal #0D9488).
   */
  reusableSeatIds?: ReadonlySet<string>;
  /**
   * Set of seat IDs currently listed for peer-to-peer resale on the passenger's
   * selected segment (rendered with a Signal Vermilion dashed border).
   */
  resaleSeatIds?: ReadonlySet<string>;
  /**
   * Optional per-seat hover/title notes (e.g., segment occupancy info in admin
   * inspector or reusable note for passenger).
   */
  seatNotes?: ReadonlyMap<string, string>;
  /** Allow clicking occupied/booked seats (used in Admin Trip Inspector). */
  allowSelectBooked?: boolean;
  /** Disable all interactions (e.g., live fleet layout preview). */
  previewOnly?: boolean;
  onSeatSelect?: (seat: SeatWithStatus) => void;
  onSeatHover?: (seat: SeatWithStatus | null) => void;
  className?: string;
}

function resolveSeatState(
  seat: SeatWithStatus,
  selectedSeatId: string | null | undefined,
  isHeld: boolean | undefined,
  isHoldUrgent: boolean | undefined,
  reusableSeatIds: ReadonlySet<string> | undefined,
  resaleSeatIds: ReadonlySet<string> | undefined
): VisualSeatState {
  if (seat.id === selectedSeatId) {
    if (isHeld && isHoldUrgent) return "urgent";
    if (isHeld) return "held";
    return "selected";
  }
  if (resaleSeatIds?.has(seat.id)) return "resale";
  if (seat.status === "booked") return "booked";
  if (reusableSeatIds?.has(seat.id)) return "reusable";
  return "available";
}

function SeatSilhouette({
  seat,
  state,
  note,
  interactive,
  onSelect,
  onHover,
}: {
  seat: SeatWithStatus;
  state: VisualSeatState;
  note?: string;
  interactive: boolean;
  onSelect?: (seat: SeatWithStatus) => void;
  onHover?: (seat: SeatWithStatus | null) => void;
}) {
  const isBooked = state === "booked";
  const isSelectedOrHeld = state === "selected" || state === "held" || state === "urgent";

  const cushionStyles: Record<VisualSeatState, string> = {
    available:
      "border-line-strong bg-surface text-ink hover:border-signal hover:bg-signal-soft/70",
    reusable:
      "border-teal bg-teal-soft text-teal-dark hover:border-teal-dark hover:bg-teal/15",
    resale:
      "border-dashed border-signal bg-signal-soft text-signal hover:border-signal-hover hover:bg-signal/15",
    selected: "border-hold bg-hold-soft text-ink ring-2 ring-hold/30",
    held: "border-hold bg-hold-soft text-ink ring-2 ring-hold/35",
    urgent: "border-urgent bg-urgent-soft text-urgent-dark ring-2 ring-urgent/30",
    booked:
      "border-occupied-border bg-occupied text-occupied-ink" +
      (interactive ? " hover:border-ink-secondary hover:text-ink" : ""),
  };

  const headrestStyles: Record<VisualSeatState, string> = {
    available: "bg-paper-muted border-line-strong",
    reusable: "bg-teal border-teal",
    resale: "bg-signal border-signal",
    selected: "bg-hold border-hold",
    held: "bg-hold border-hold",
    urgent: "bg-urgent border-urgent",
    booked: "bg-occupied-border border-occupied-border",
  };

  const stateLabel: Record<VisualSeatState, string> = {
    available: "available",
    reusable: "available for your segment (occupied on another leg)",
    resale: "listed for peer-to-peer resale at face value",
    selected: "selected",
    held: "held for your session",
    urgent: "held, expiring soon",
    booked: "occupied",
  };

  return (
    <button
      type="button"
      disabled={!interactive}
      aria-pressed={interactive && !isBooked ? isSelectedOrHeld : isSelectedOrHeld || undefined}
      aria-label={`Seat ${seat.seat_number}, ${stateLabel[state]}${note ? `. ${note}` : ""}`}
      title={note ?? `Seat ${seat.seat_number} · ${stateLabel[state]}`}
      onClick={() => interactive && onSelect?.(seat)}
      onMouseEnter={() => onHover?.(seat)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(seat)}
      onBlur={() => onHover?.(null)}
      className={`group relative flex h-12 w-11 shrink-0 flex-col items-center justify-end rounded-lg border pb-1.5 pt-2 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal ${
        interactive ? "cursor-pointer" : "cursor-not-allowed"
      } ${cushionStyles[state]}`}
    >
      {/* Tactile headrest pillow cap */}
      <span
        aria-hidden="true"
        className={`absolute top-1 h-1.5 w-7 rounded-full border transition-colors ${headrestStyles[state]}`}
      />
      {/* Segment-reusable or resale corner marker */}
      {state === "reusable" && (
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-teal"
        />
      )}
      {state === "resale" && (
        <span
          aria-hidden="true"
          className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-signal"
        />
      )}
      <span className="font-mono text-[11px] font-semibold leading-none tracking-tight tabular-nums">
        {seat.seat_number}
      </span>
    </button>
  );
}

/**
 * Architectural top-down executive coach schematic.
 * Supports dynamic bus layouts (2-2, 2-1, 1-1, etc.) from backend seat data,
 * Indonesian right-hand-drive cockpit, left front entry door notch, center aisle
 * runner, rear exit marker, and segment-reusable / hold states.
 */
export function BusCabinMap({
  seats,
  bus,
  selectedSeatId,
  isHeld = false,
  isHoldUrgent = false,
  reusableSeatIds,
  resaleSeatIds,
  seatNotes,
  allowSelectBooked = false,
  previewOnly = false,
  onSeatSelect,
  onSeatHover,
  className = "",
}: BusCabinMapProps) {
  const rows = new Map<string, SeatWithStatus[]>();
  for (const seat of seats) {
    const key = seat.seat_row ?? "?";
    const bucket = rows.get(key);
    if (bucket) bucket.push(seat);
    else rows.set(key, [seat]);
  }

  const sortedRowLabels = [...rows.keys()].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );

  const totalCols = Math.max(1, (bus.columns_left || 0) + (bus.columns_right || 0));

  return (
    <div className={`inline-flex flex-col items-center ${className}`}>
      {/* Coach Outer Shell */}
      <div className="relative flex flex-col rounded-[28px] border border-line-strong bg-surface px-4 pb-5 pt-3 sm:px-6">
        {/* Curved Front Windshield Header */}
        <div className="mb-3 flex flex-col items-center">
          <svg
            viewBox="0 0 240 24"
            className="h-5 w-full max-w-[240px] text-line-strong"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 20 C 56 4, 184 4, 228 20"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M36 22 C 74 11, 166 11, 204 22"
              stroke="#E5E2D9"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </svg>

          {/* Front Entry Door (left) & Driver Cockpit (right — Indonesian RHD) */}
          <div className="mt-1 flex w-full items-center justify-between gap-4 border-b border-dashed border-line pb-3">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="-ml-4 h-6 w-1.5 rounded-r bg-signal sm:-ml-6"
              />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                Entry
              </span>
            </div>

            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Front
            </span>

            <div className="flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2 py-1 text-ink-secondary">
              <IconSteeringWheel className="h-3.5 w-3.5" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                Driver
              </span>
            </div>
          </div>
        </div>

        {/* Cabin Rows */}
        <div className="relative flex flex-col gap-2">
          {/* Center aisle runner guide */}
          {bus.columns_left > 0 && bus.columns_right > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 flex -translate-x-1/2 flex-col items-center justify-around py-3 opacity-35"
            >
              <span className="h-full w-px border-l border-dashed border-line-strong" />
            </div>
          )}

          {sortedRowLabels.map((rowLabel) => {
            const rowSeats = [...(rows.get(rowLabel) ?? [])].sort(
              (a, b) => (a.seat_column ?? 0) - (b.seat_column ?? 0)
            );

            return (
              <div key={rowLabel} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-4 shrink-0 text-right font-mono text-[10px] font-semibold text-ink-muted"
                >
                  {rowLabel}
                </span>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {rowSeats.map((seat) => {
                    const state = resolveSeatState(
                      seat,
                      selectedSeatId,
                      isHeld,
                      isHoldUrgent,
                      reusableSeatIds,
                      resaleSeatIds
                    );
                    const interactive =
                      !previewOnly &&
                      (seat.status !== "booked" ||
                        allowSelectBooked ||
                        Boolean(resaleSeatIds?.has(seat.id)));
                    const isAfterAisle =
                      bus.columns_left > 0 && seat.seat_column === bus.columns_left + 1;

                    return (
                      <div key={seat.id} className="flex items-center gap-1.5 sm:gap-2">
                        {isAfterAisle && (
                          <div
                            aria-hidden="true"
                            className="flex w-5 shrink-0 items-center justify-center sm:w-7"
                          >
                            <span className="h-1 w-1 rounded-full bg-line-strong" />
                          </div>
                        )}
                        <SeatSilhouette
                          seat={seat}
                          state={state}
                          note={seatNotes?.get(seat.id)}
                          interactive={interactive}
                          onSelect={onSeatSelect}
                          onHover={onSeatHover}
                        />
                      </div>
                    );
                  })}
                </div>

                <span
                  aria-hidden="true"
                  className="w-4 shrink-0 font-mono text-[10px] font-semibold text-ink-muted"
                >
                  {rowLabel}
                </span>
              </div>
            );
          })}
        </div>

        {/* Rear Cabin Footer & Exit Marker */}
        <div className="mt-4 flex items-center justify-between border-t border-dashed border-line pt-2.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-caption">
            {bus.columns_left}-{bus.columns_right} · {totalCols}/row
          </span>
          <span className="rounded border border-line bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            Rear Exit
          </span>
        </div>
      </div>
    </div>
  );
}

/** Consistent seat state legend matching BusCabinMap tokens. */
export function BusCabinLegend({
  showReusable = false,
  showResale = false,
  selectedLabel = "Held / Selected",
  bookedLabel = "Occupied",
  reusableLabel = "Segment-reusable",
  resaleLabel = "Resale seat",
}: {
  showReusable?: boolean;
  showResale?: boolean;
  selectedLabel?: string;
  bookedLabel?: string;
  reusableLabel?: string;
  resaleLabel?: string;
}) {
  const items = [
    {
      label: "Available",
      swatch: "border-line-strong bg-surface",
      cap: "bg-paper-muted",
    },
    ...(showReusable
      ? [
          {
            label: reusableLabel,
            swatch: "border-teal bg-teal-soft",
            cap: "bg-teal",
          },
        ]
      : []),
    ...(showResale
      ? [
          {
            label: resaleLabel,
            swatch: "border-dashed border-signal bg-signal-soft",
            cap: "bg-signal",
          },
        ]
      : []),
    {
      label: selectedLabel,
      swatch: "border-hold bg-hold-soft",
      cap: "bg-hold",
    },
    {
      label: bookedLabel,
      swatch: "border-occupied-border bg-occupied",
      cap: "bg-occupied-border",
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-secondary">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`relative inline-flex h-4 w-4 items-start justify-center rounded border pt-0.5 ${item.swatch}`}
          >
            <span className={`h-0.5 w-2 rounded-full ${item.cap}`} />
          </span>
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}

/** Helper to synthesize preview seats matching backend GenerateBusSeats (A1, A2...). */
export function buildPreviewSeats(
  totalRows: number,
  columnsLeft: number,
  columnsRight: number
): SeatWithStatus[] {
  const safeRows = Math.min(Math.max(0, totalRows), 26);
  const safeLeft = Math.min(Math.max(0, columnsLeft), 4);
  const safeRight = Math.min(Math.max(0, columnsRight), 4);
  const totalCols = safeLeft + safeRight;
  if (safeRows === 0 || totalCols === 0) return [];

  const result: SeatWithStatus[] = [];
  for (let r = 0; r < safeRows; r++) {
    const rowLetter = String.fromCharCode(65 + r);
    for (let c = 1; c <= totalCols; c++) {
      result.push({
        id: `preview-${rowLetter}${c}`,
        seat_number: `${rowLetter}${c}`,
        seat_row: rowLetter,
        seat_column: c,
        status: "available",
      });
    }
  }
  return result;
}
