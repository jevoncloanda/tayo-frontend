import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl">🚏</p>
      <h1 className="text-2xl font-bold text-fg">This stop doesn&apos;t exist</h1>
      <p className="max-w-sm text-sm text-fg-muted">
        The page you were looking for isn&apos;t on any of our routes.
      </p>
      <Link href="/" className="btn-primary mt-2">
        Back to trip search
      </Link>
    </main>
  );
}
