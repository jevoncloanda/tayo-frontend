import { Navbar } from "@/components/ui/Navbar";

export default function PassengerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
