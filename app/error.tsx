"use client";

import { useEffect } from "react";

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
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl">🛠️</p>
      <h1 className="text-2xl font-bold text-fg">Something broke on our end</h1>
      <p className="max-w-sm text-sm text-fg-muted">
        The page couldn&apos;t be displayed. Trying again often clears it.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-2">
        Try again
      </button>
    </main>
  );
}
