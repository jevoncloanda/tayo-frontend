import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-10">
      <Link href="/" className="text-2xl font-bold tracking-tight text-brand">
        TAYO
      </Link>
      {children}
    </div>
  );
}
