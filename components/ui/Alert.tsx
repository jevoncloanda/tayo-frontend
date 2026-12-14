import type { ReactNode } from "react";
import { IconAlertCircle, IconCheck } from "./Icons";

type Tone = "error" | "success" | "info" | "warning";

const TONES: Record<Tone, string> = {
  error: "border-urgent-border bg-urgent-soft text-urgent-dark",
  success: "border-confirmed-border bg-confirmed-soft text-confirmed",
  info: "border-teal-border bg-teal-soft text-teal-dark",
  warning: "border-hold-border bg-hold-soft text-hold-dark",
};

/**
 * Status callout. Errors use role="alert"; success, info, and warning use polite role="status".
 */
export function Alert({
  tone = "error",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${TONES[tone]} ${className}`}
    >
      <span className="mt-0.5 shrink-0">
        {tone === "success" ? (
          <IconCheck className="h-4 w-4" />
        ) : (
          <IconAlertCircle className="h-4 w-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
