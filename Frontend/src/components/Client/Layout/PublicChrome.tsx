"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Client/Layout/Navbar";
import { Footer } from "@/components/Client/Layout/Footer";

export function PublicChrome({ position }: { position: "top" | "bottom" }) {
  const path = usePathname();
  if (path.startsWith("/super-admin/") || path === "/super-admin" || path === "/admin" || path.startsWith("/admin/")) return null;
  return position === "top" ? <Navbar /> : <Footer />;
}
