import type { CSSProperties, ReactNode } from "react";

interface TicketCardProps {
  children: ReactNode;
  className?: string;
  /** Background color behind the ticket so semi-circle side notches cut cleanly. */
  notchBg?: string;
}

/**
 * Tactile boarding-pass surface: crisp #FFFFFF elevation with a 1px #E5E2D9 rule.
 * Combine with <TicketPerforation /> to add horizontal perforated dividers and
 * authentic ticket side notches.
 */
export function TicketCard({ children, className = "", notchBg }: TicketCardProps) {
  const style = notchBg ? ({ "--notch-bg": notchBg } as CSSProperties) : undefined;
  return (
    <div
      style={style}
      className={`relative rounded-2xl border border-line bg-surface ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Horizontal perforated divider with matching left & right semi-circle cutouts.
 * Must live inside a <TicketCard>.
 */
export function TicketPerforation({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center ${className}`} aria-hidden="true">
      <span
        className="absolute -left-[9px] h-4 w-4 rounded-full border-r border-line"
        style={{ backgroundColor: "var(--notch-bg, #F7F6F2)" }}
      />
      <div className="w-full border-t border-dashed border-line-strong" />
      <span
        className="absolute -right-[9px] h-4 w-4 rounded-full border-l border-line"
        style={{ backgroundColor: "var(--notch-bg, #F7F6F2)" }}
      />
    </div>
  );
}

/**
 * Vertical perforated divider for wide desktop ticket-strip boarding passes.
 * Renders as a horizontal perforation on small screens and vertical on md+.
 */
export function TicketStripSplit({ className = "" }: { className?: string }) {
  return (
    <>
      <div className={`md:hidden ${className}`}>
        <TicketPerforation />
      </div>
      <div
        className={`relative hidden w-0 self-stretch md:flex md:flex-col md:items-center ${className}`}
        aria-hidden="true"
      >
        <span
          className="absolute -top-[9px] h-4 w-4 rounded-full border-b border-line"
          style={{ backgroundColor: "var(--notch-bg, #F7F6F2)" }}
        />
        <div className="h-full border-l border-dashed border-line-strong" />
        <span
          className="absolute -bottom-[9px] h-4 w-4 rounded-full border-t border-line"
          style={{ backgroundColor: "var(--notch-bg, #F7F6F2)" }}
        />
      </div>
    </>
  );
}
