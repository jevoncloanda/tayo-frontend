"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/panel", label: "Overview", exact: true },
  { href: "/panel/bookings", label: "Bookings" },
  { href: "/panel/trips", label: "Trips" },
  { href: "/panel/buses", label: "Buses" },
  { href: "/panel/routes", label: "Routes" },
  { href: "/panel/stops", label: "Stops" },
];

export function PanelSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-full shrink-0 gap-1 overflow-x-auto border-b border-line
                      bg-ink-raised p-3 md:w-56 md:flex-col md:overflow-visible
                      md:border-b-0 md:border-r md:p-4">
      <Link
        href="/"
        className="hidden px-3 pb-4 text-lg font-bold tracking-tight text-brand md:block"
      >
        TAYO
      </Link>

      {LINKS.map((link) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-brand/15 text-brand"
                : "text-fg-muted hover:bg-surface-hover hover:text-fg"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </aside>
  );
}
