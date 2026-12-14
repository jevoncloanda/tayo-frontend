"use client";

import { useEffect } from "react";
import { TicketCard } from "@/components/ui/TicketCard";
import { IconAlertCircle, IconRefresh } from "@/components/ui/Icons";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <TicketCard className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-urgent-border bg-urgent-soft text-urgent">
          <IconAlertCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-xl font-bold tracking-tight text-ink">
          Service interruption
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          This screen encountered an unexpected error. Retrying usually restores the connection.
        </p>
        <button type="button" onClick={reset} className="btn-primary mt-6 w-full">
          <IconRefresh className="h-4 w-4" />
          Retry view
        </button>
      </TicketCard>
    </main>
  );
}
