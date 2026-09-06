"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight text-fg">
          TAYO
        </Link>

        <div className="flex items-center gap-1 text-sm">
          {loading ? (
            <div className="skeleton h-8 w-28" aria-hidden="true" />
          ) : user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/panel"
                  className="rounded-lg px-3 py-2 font-medium text-fg-muted hover:bg-surface-hover hover:text-fg"
                >
                  Panel
                </Link>
              )}
              <Link
                href="/bookings"
                aria-current={pathname.startsWith("/bookings") ? "page" : undefined}
                className={`rounded-lg px-3 py-2 font-medium hover:bg-surface-hover hover:text-fg ${
                  pathname.startsWith("/bookings") ? "text-fg" : "text-fg-muted"
                }`}
              >
                My Bookings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="rounded-lg px-3 py-2 font-medium text-fg-muted hover:bg-surface-hover
                           hover:text-fg disabled:opacity-50"
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 font-medium text-fg-muted hover:bg-surface-hover hover:text-fg"
              >
                Sign in
              </Link>
              <Link href="/register" className="btn-primary min-h-9 px-3 py-1.5">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
