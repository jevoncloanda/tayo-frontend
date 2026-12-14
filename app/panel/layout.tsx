"use client";

import { useEffect } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { PanelSidebar } from "@/components/panel/PanelSidebar";
import { useAuth } from "@/hooks/useAuth";

export default function PanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login?next=%2Fpanel");
    else if (!isAdmin) router.replace("/");
  }, [loading, user, isAdmin, router]);

  // Children stay unmounted until the role is confirmed, so admin requests
  // never fire on behalf of a non-admin user.
  if (loading || !isAdmin) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-dispatch font-mono text-xs uppercase tracking-[0.1em] text-ink-secondary"
      >
        {loading ? "Verifying dispatch credentials…" : "Redirecting…"}
      </div>
    );
  }

  return (
    <div
      style={{ "--notch-bg": "#F8F8F6" } as CSSProperties}
      className="flex min-h-screen flex-col bg-dispatch text-ink md:flex-row"
    >
      <PanelSidebar />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {children}
      </main>
    </div>
  );
}
