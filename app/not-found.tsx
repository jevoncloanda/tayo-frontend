import Link from "next/link";
import { TicketCard } from "@/components/ui/TicketCard";
import { IconArrowLeft, IconCompass } from "@/components/ui/Icons";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <TicketCard className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-paper text-ink-secondary">
          <IconCompass className="h-6 w-6" />
        </div>
        <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-ink-caption">
          HTTP 404
        </p>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-ink">
          Terminal not found
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          The page or route you requested is not on any active TAYO schedule.
        </p>
        <Link href="/" className="btn-primary mt-6 w-full">
          <IconArrowLeft className="h-4 w-4" />
          Return to Departure Board
        </Link>
      </TicketCard>
    </main>
  );
}
