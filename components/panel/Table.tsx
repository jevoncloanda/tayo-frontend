import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.025em] text-ink sm:text-[26px]">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-ink-secondary">{description}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line bg-paper/80">
            {headers.map((header, idx) => (
              <th
                key={`${header}-${idx}`}
                scope="col"
                className="px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-caption"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({
  children,
  selected = false,
  onClick,
}: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={`transition-colors ${
        selected ? "bg-signal-soft/60" : "hover:bg-paper/60"
      } ${onClick ? "cursor-pointer" : ""}`}
    >
      {children}
    </tr>
  );
}

export function Cell({
  children,
  muted,
  mono,
  nowrap,
  align = "left",
}: {
  children: ReactNode;
  muted?: boolean;
  mono?: boolean;
  nowrap?: boolean;
  align?: "left" | "right";
}) {
  return (
    <td
      className={`px-4 py-3 ${muted ? "text-ink-secondary" : "text-ink"} ${
        mono ? "font-mono text-xs tabular-nums" : ""
      } ${nowrap ? "whitespace-nowrap" : ""} ${align === "right" ? "text-right" : ""}`}
    >
      {children}
    </td>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-ink-secondary">
        {children}
      </td>
    </tr>
  );
}

export function TableSkeleton({ colSpan, rows = 5 }: { colSpan: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <tr key={i}>
          <td className="px-4 py-3.5" colSpan={colSpan}>
            <Skeleton className="h-4 w-full" />
          </td>
        </tr>
      ))}
    </>
  );
}
