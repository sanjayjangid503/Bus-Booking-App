
"use client";

import Link from "next/link";
import { BusFront, LayoutDashboard, MapPin, Settings, Ticket, UserRound, Users } from "lucide-react";

const links = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/buses", label: "Buses & schedules", icon: BusFront },
  { href: "/admin/routes", label: "Routes", icon: MapPin },
  { href: "/admin/bookings", label: "Bookings", icon: Ticket },
  { href: "/admin/profile", label: "Profile", icon: UserRound },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminSidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-2 lg:flex-col">
        {links.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
            className={"flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold " + (pathname === href ? "bg-brand text-white" : "text-muted hover:bg-surface-2")}>
            <Icon className="size-4" aria-hidden />{label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
