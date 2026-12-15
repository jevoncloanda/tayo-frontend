"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { IconDashboard, IconLogOut, IconSwap, IconTicket, IconUser } from "./Icons";
import { TayoBrand } from "./TayoBrand";

export function BrandMark({ dark = false }: { dark?: boolean }) {
  return <TayoBrand variant={dark ? "dispatch" : "horizontal"} />;
}

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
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

  const isBoard = pathname === "/" || pathname.startsWith("/trips");
  const isMarket = pathname.startsWith("/marketplace");
  const isTickets = pathname.startsWith("/bookings");

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            aria-label="TAYO Departure Board"
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal"
          >
            <TayoBrand variant="horizontal" />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 sm:flex">
            <Link
              href="/"
              aria-current={isBoard ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isBoard
                  ? "bg-surface text-ink shadow-[inset_0_0_0_1px_#E5E2D9]"
                  : "text-ink-secondary hover:bg-paper-muted hover:text-ink"
              }`}
            >
              Departures
            </Link>
            <Link
              href="/marketplace"
              aria-current={isMarket ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isMarket
                  ? "bg-surface text-ink shadow-[inset_0_0_0_1px_#E5E2D9]"
                  : "text-ink-secondary hover:bg-paper-muted hover:text-ink"
              }`}
            >
              <IconSwap className="h-3.5 w-3.5" />
              Resale Market
            </Link>
            {user && (
              <Link
                href="/bookings"
                aria-current={isTickets ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isTickets
                    ? "bg-surface text-ink shadow-[inset_0_0_0_1px_#E5E2D9]"
                    : "text-ink-secondary hover:bg-paper-muted hover:text-ink"
                }`}
              >
                <IconTicket className="h-3.5 w-3.5" />
                My Tickets
              </Link>
            )}
            {user?.role === "admin" && (
              <Link
                href="/panel"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-paper-muted hover:text-ink"
              >
                <IconDashboard className="h-3.5 w-3.5" />
                Dispatch
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 text-sm">
          <Link
            href="/marketplace"
            aria-current={isMarket ? "page" : undefined}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold sm:hidden ${
              isMarket
                ? "border border-line bg-surface text-ink"
                : "text-ink-secondary hover:bg-paper-muted hover:text-ink"
            }`}
          >
            <IconSwap className="h-3.5 w-3.5" />
            Resale
          </Link>
          {loading ? (
            <div className="skeleton h-9 w-32 rounded-lg" aria-hidden="true" />
          ) : user ? (
            <>
              <Link
                href="/bookings"
                aria-current={isTickets ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold sm:hidden ${
                  isTickets
                    ? "border border-line bg-surface text-ink"
                    : "text-ink-secondary hover:bg-paper-muted hover:text-ink"
                }`}
              >
                <IconTicket className="h-3.5 w-3.5" />
                Tickets
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/panel"
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-obsidian px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-obsidian-hover sm:hidden"
                >
                  Dispatch
                </Link>
              )}
              <div className="hidden items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 sm:inline-flex">
                <IconUser className="h-3.5 w-3.5 text-ink-caption" />
                <span className="max-w-[140px] truncate text-xs font-medium text-ink">
                  {user.name || user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                aria-label="Sign out"
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-line-strong hover:text-ink disabled:opacity-50"
              >
                <IconLogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {signingOut ? "Signing out…" : "Sign out"}
                </span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-paper-muted hover:text-ink"
              >
                Sign in
              </Link>
              <Link href="/register" className="btn-primary min-h-9 px-3.5 py-1.5 text-xs sm:text-sm">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
