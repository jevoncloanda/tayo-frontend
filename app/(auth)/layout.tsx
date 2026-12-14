import Link from "next/link";
import { BrandMark } from "@/components/ui/Navbar";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <Link
        href="/"
        className="mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal"
      >
        <BrandMark />
      </Link>
      {children}
      <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-caption">
        TAYO Intercity Transit · WIB (UTC+7)
      </p>
    </div>
  );
}
