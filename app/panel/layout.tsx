"use client";

import { useEffect } from "react";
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

  // Children stay unmounted until the role is confirmed, so the panel pages
  // never fire admin requests on behalf of a non-admin.
  if (loading || !isAdmin) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center text-sm text-fg-muted"
      >
        {loading ? "Checking your access…" : "Redirecting…"}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink md:flex-row">
      <PanelSidebar />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
