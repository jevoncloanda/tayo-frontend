"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { BrandMark } from "@/components/ui/Navbar";
import {
  IconArrowLeft,
  IconBus,
  IconCompass,
  IconDashboard,
  IconLogOut,
  IconMapPin,
  IconMenu,
  IconRoute,
  IconTicket,
  IconX,
} from "@/components/ui/Icons";

const LINKS = [
  { href: "/panel", label: "Overview", icon: IconDashboard, exact: true },
  { href: "/panel/trips", label: "Trips", icon: IconCompass },
  { href: "/panel/bookings", label: "Bookings", icon: IconTicket },
  { href: "/panel/routes", label: "Routes", icon: IconRoute },
  { href: "/panel/stops", label: "Stops", icon: IconMapPin },
  { href: "/panel/buses", label: "Fleet / Buses", icon: IconBus },
];

export function PanelSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col bg-obsidian text-white">
      <div className="flex items-center justify-between border-b border-obsidian-line px-5 py-5">
        <Link href="/panel" onClick={() => setMobileOpen(false)} className="flex flex-col gap-1">
          <BrandMark dark />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A909E]">
            Dispatch Console
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-obsidian-line text-[#A3A9B6] hover:text-white md:hidden"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Dispatch sections" className="flex-1 space-y-1 px-3 py-4">
        {LINKS.map((link) => {
          const Icon = link.icon;
          const isRouteStops =
            link.href === "/panel/routes" && pathname.startsWith("/panel/route-stops");
          const active = link.exact
            ? pathname === link.href
            : pathname.startsWith(link.href) || isRouteStops;

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-signal text-white"
                  : "text-[#B5BBC8] hover:bg-obsidian-hover hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-obsidian-line p-3 space-y-1.5">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#B5BBC8] transition-colors hover:bg-obsidian-hover hover:text-white"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          Passenger Departure Board
        </Link>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-obsidian-surface px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {user?.name || "Dispatcher"}
            </p>
            <p className="truncate font-mono text-[10px] text-[#8A909E]">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#B5BBC8] transition-colors hover:bg-obsidian-hover hover:text-white disabled:opacity-40"
          >
            <IconLogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-obsidian-line bg-obsidian px-4 py-3 text-white md:hidden">
        <Link href="/panel" className="flex items-center gap-2.5">
          <BrandMark dark />
          <span className="rounded bg-obsidian-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B5BBC8]">
            Dispatch
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open dispatch navigation"
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-obsidian-line text-white hover:bg-obsidian-hover"
        >
          <IconMenu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Collapsible Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-ink/60 md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-64 shrink-0 border-r border-obsidian-line"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Persistent Obsidian Rail */}
      <aside className="hidden w-60 shrink-0 border-r border-obsidian-line md:sticky md:top-0 md:block md:h-screen">
        {navContent}
      </aside>
    </>
  );
}
