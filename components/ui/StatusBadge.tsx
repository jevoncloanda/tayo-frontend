import type { BookingStatus } from "@/types";

export type TransitStatus =
  | BookingStatus
  | "held"
  | "expired"
  | "active"
  | "released"
  | "listed";

const STYLES: Record<TransitStatus, { pill: string; dot: string; label: string }> = {
  confirmed: {
    pill: "border-confirmed-border bg-confirmed-soft text-confirmed",
    dot: "bg-confirmed",
    label: "CONFIRMED",
  },
  pending: {
    pill: "border-hold-border bg-hold-soft text-hold-dark",
    dot: "bg-hold",
    label: "PENDING",
  },
  held: {
    pill: "border-hold-border bg-hold-soft text-hold-dark",
    dot: "bg-hold",
    label: "HELD",
  },
  active: {
    pill: "border-teal-border bg-teal-soft text-teal-dark",
    dot: "bg-teal",
    label: "ACTIVE",
  },
  cancelled: {
    pill: "border-urgent-border bg-urgent-soft text-urgent-dark",
    dot: "bg-urgent",
    label: "CANCELLED",
  },
  expired: {
    pill: "border-line-strong bg-paper-muted text-ink-secondary",
    dot: "bg-ink-muted",
    label: "EXPIRED",
  },
  released: {
    pill: "border-line bg-paper-muted text-ink-secondary",
    dot: "bg-ink-muted",
    label: "RELEASED",
  },
  listed: {
    pill: "border-signal-border bg-signal-soft text-signal",
    dot: "bg-signal",
    label: "LISTED",
  },
  transferred: {
    pill: "border-teal-border bg-teal-soft text-teal-dark",
    dot: "bg-teal",
    label: "TRANSFERRED",
  },
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: TransitStatus;
  className?: string;
}) {
  const token = STYLES[status] ?? STYLES.pending;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.06em] ${token.pill} ${className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${token.dot}`} />
      {token.label}
    </span>
  );
}
