import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/hooks/useAuth";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "TAYO · Executive Intercity Transit",
    template: "%s · TAYO",
  },
  description: "Executive intercity bus departures, cabin seat selection, and digital boarding passes.",
};

export const viewport: Viewport = {
  themeColor: "#F7F6F2",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased selection:bg-signal/15 selection:text-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
