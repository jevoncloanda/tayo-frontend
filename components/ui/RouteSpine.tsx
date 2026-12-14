import { deriveStationCode } from "@/lib/format";
import type { StopEntry } from "@/types";

interface HorizontalRouteSpineProps {
  /** Full ordered stop list when available (e.g., TripDetail). */
  stops?: StopEntry[];
  /** Selected boarding stop ID to highlight active segment. */
  fromStopId?: string | null;
  /** Selected alighting stop ID to highlight active segment. */
  toStopId?: string | null;
  /** Fallback endpoint labels when full stop list isn't returned (e.g., TripSummary). */
  fromLabel?: string;
  fromCity?: string;
  toLabel?: string;
  toCity?: string;
  routeFallback?: string;
  className?: string;
}

/**
 * Horizontal transit spine showing stops along a route and highlighting the
 * user's active segment in Signal Vermilion (#E85D2A).
 */
export function HorizontalRouteSpine({
  stops,
  fromStopId,
  toStopId,
  fromLabel,
  fromCity,
  toLabel,
  toCity,
  routeFallback,
  className = "",
}: HorizontalRouteSpineProps) {
  if (stops && stops.length >= 2) {
    const ordered = [...stops].sort((a, b) => a.stop_order - b.stop_order);
    const fromIdx = fromStopId ? ordered.findIndex((s) => s.stop.id === fromStopId) : -1;
    const toIdx = toStopId ? ordered.findIndex((s) => s.stop.id === toStopId) : -1;
    const hasSegment = fromIdx >= 0 && toIdx > fromIdx;

    return (
      <div className={`w-full ${className}`} aria-label="Route stops">
        <div className="flex items-center">
          {ordered.map((entry, idx) => {
            const inSegment = hasSegment
              ? idx >= fromIdx && idx <= toIdx
              : true;
            const isEndpoint = hasSegment
              ? idx === fromIdx || idx === toIdx
              : idx === 0 || idx === ordered.length - 1;
            const legActive = hasSegment ? idx >= fromIdx && idx < toIdx : true;

            return (
              <div
                key={entry.stop.id}
                className={`flex items-center ${idx < ordered.length - 1 ? "flex-1" : ""}`}
              >
                <div className="group relative flex flex-col items-center">
                  <span
                    title={`${entry.stop.name}${entry.stop.city ? ` (${entry.stop.city})` : ""}`}
                    className={`block shrink-0 rounded-full transition-colors ${
                      isEndpoint
                        ? "h-2.5 w-2.5 border-2 border-signal bg-signal"
                        : inSegment
                          ? "h-2 w-2 border-2 border-signal bg-surface"
                          : "h-2 w-2 border-[1.5px] border-line-strong bg-surface"
                    }`}
                  />
                </div>
                {idx < ordered.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`h-[2px] flex-1 ${
                      legActive ? "bg-signal" : "bg-line"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-medium text-ink">
            {hasSegment ? ordered[fromIdx].stop.name : ordered[0].stop.name}
          </span>
          <span className="shrink-0 font-mono text-[10px] text-ink-caption tabular-nums">
            {hasSegment
              ? `${toIdx - fromIdx} ${toIdx - fromIdx === 1 ? "leg" : "legs"} · ${ordered.length} stops`
              : `${ordered.length} stops`}
          </span>
          <span className="truncate text-right font-medium text-ink">
            {hasSegment ? ordered[toIdx].stop.name : ordered[ordered.length - 1].stop.name}
          </span>
        </div>
      </div>
    );
  }

  // Honest 2-node segment or corridor view when full intermediate stops aren't in payload
  const left = fromLabel ?? routeFallback?.split(/\s*[-–—→]\s*/)[0]?.trim() ?? "Origin";
  const right = toLabel ?? routeFallback?.split(/\s*[-–—→]\s*/).slice(-1)[0]?.trim() ?? "Destination";
  const sameSplit = !fromLabel && !toLabel && left === right;

  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />
        <span className="h-[2px] flex-1 bg-signal" aria-hidden="true" />
        <span
          className="h-2 w-2 shrink-0 rounded-full border-[1.5px] border-signal bg-surface"
          aria-hidden="true"
        />
        <span className="h-[2px] flex-1 bg-signal" aria-hidden="true" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-ink-caption">
            {deriveStationCode(left, fromCity)}
          </span>
          <span className="truncate font-medium text-ink">{left}</span>
        </span>
        {!sameSplit && (
          <span className="flex min-w-0 items-center gap-1.5 text-right">
            <span className="truncate font-medium text-ink">{right}</span>
            <span className="font-mono text-[10px] font-semibold tracking-wider text-ink-caption">
              {deriveStationCode(right, toCity)}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

interface VerticalRouteSpineProps {
  stops: StopEntry[];
  fromStopId?: string | null;
  toStopId?: string | null;
  /** Optional click handler to let passengers pick stops directly on the spine. */
  onSelectStop?: (entry: StopEntry) => void;
  className?: string;
}

/**
 * Connected vertical transit line for route details, boarding pickers, and the
 * admin route stop editor.
 */
export function VerticalRouteSpine({
  stops,
  fromStopId,
  toStopId,
  onSelectStop,
  className = "",
}: VerticalRouteSpineProps) {
  const ordered = [...stops].sort((a, b) => a.stop_order - b.stop_order);
  const fromIdx = fromStopId ? ordered.findIndex((s) => s.stop.id === fromStopId) : -1;
  const toIdx = toStopId ? ordered.findIndex((s) => s.stop.id === toStopId) : -1;
  const hasSegment = fromIdx >= 0 && toIdx > fromIdx;

  return (
    <ol className={`relative ${className}`}>
      {ordered.map((entry, idx) => {
        const isLast = idx === ordered.length - 1;
        const isFrom = entry.stop.id === fromStopId;
        const isTo = entry.stop.id === toStopId;
        const inSegment = hasSegment ? idx >= fromIdx && idx <= toIdx : isFrom || isTo;
        const lineActive = hasSegment && idx >= fromIdx && idx < toIdx;
        const code = deriveStationCode(entry.stop.name, entry.stop.city);

        const content = (
          <div className="flex items-start gap-3.5">
            <div className="relative flex flex-col items-center pt-0.5">
              <span
                className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                  isFrom || isTo
                    ? "bg-signal text-white"
                    : inSegment
                      ? "border-2 border-signal bg-signal-soft text-signal"
                      : "border border-line-strong bg-surface text-ink-secondary"
                }`}
              >
                {String(entry.stop_order).padStart(2, "0")}
              </span>
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`mt-1 h-7 w-[2px] ${lineActive ? "bg-signal" : "bg-line"}`}
                />
              )}
            </div>

            <div className={`min-w-0 flex-1 ${isLast ? "pb-0" : "pb-4"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold tracking-wider text-ink-caption">
                  {code}
                </span>
                <span
                  className={`text-sm font-semibold ${
                    isFrom || isTo ? "text-ink" : inSegment ? "text-ink" : "text-ink-secondary"
                  }`}
                >
                  {entry.stop.name}
                </span>
                {isFrom && (
                  <span className="rounded bg-signal-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-signal">
                    Board
                  </span>
                )}
                {isTo && (
                  <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                    Alight
                  </span>
                )}
              </div>
              {entry.stop.city && (
                <p className="mt-0.5 text-xs text-ink-caption">{entry.stop.city}</p>
              )}
            </div>
          </div>
        );

        return (
          <li key={entry.stop.id}>
            {onSelectStop ? (
              <button
                type="button"
                onClick={() => onSelectStop(entry)}
                className="w-full rounded-lg px-2 py-1 text-left transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
              >
                {content}
              </button>
            ) : (
              <div className="px-1">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
