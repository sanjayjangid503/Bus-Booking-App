import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/app/layouts/providers";
import { Suspense } from "react";
import { PublicChrome } from "@/components/Client/Layout/PublicChrome";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "BusGo: Book bus tickets online",
    template: "%s · BusGo",
  },
  description: "Search buses, pick your seats and book intercity bus tickets in seconds.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>
          <Suspense><PublicChrome position="top" /></Suspense>
          <main className="flex-1">{children}</main>
          <Suspense><PublicChrome position="bottom" /></Suspense>
        </Providers>
      </body>
    </html>
  );
}
