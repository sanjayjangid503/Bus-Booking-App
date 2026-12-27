"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { BusFront, LayoutDashboard, MapPin, Ticket, Users, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/lib/endpoints";
import { useQuery } from "@/lib/hooks";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/Feedback";
const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/buses", label: "Buses & schedules", icon: BusFront },
  { href: "/admin/routes", label: "Routes", icon: MapPin },
  { href: "/admin/bookings", label: "Bookings", icon: Ticket },
  { href: "/admin/users", label: "Users", icon: Users },
];
export function AdminShell({ children }: { children: ReactNode }) {
  const { ready, token } = useAuth();
  const pathname = usePathname();
  // Always re-check against the server; a stored browser role cannot grant access.
  const access = useQuery(ready && token ? "admin-access:" + token + ":" + pathname : null, () => authApi.me());
  if (!ready) return <p className="p-8" role="status">Checking access...</p>;
  if (!token) return <div className="mx-auto max-w-lg space-y-4 p-10"><h1 className="text-2xl font-bold">Admin sign in</h1><p className="text-muted">Sign in with your administrator account to continue.</p><ButtonLink href={"/login?next=" + encodeURIComponent(pathname)}>Sign in</ButtonLink></div>;
  if (access.loading) return <p className="p-8" role="status">Checking administrator access...</p>;
  if (access.error) return <div className="p-8"><ErrorBanner message={access.error} action={<Button onClick={access.refetch}>Retry</Button>} /></div>;
  if (access.data?.user.role !== "ADMIN") return <div className="p-10"><h1 className="text-2xl font-bold">Administrator access required</h1><p className="my-4 text-muted">This account does not have permission to open the admin panel.</p><ButtonLink href="/">Back to BusGo</ButtonLink></div>;
  return <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
    <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
      <div className="mb-5 flex items-center gap-2 px-3 text-lg font-extrabold"><ShieldCheck className="size-6 text-brand" /> BusGo Admin</div>
      <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-2 lg:flex-col">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
          className={"flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold " + (pathname === href ? "bg-brand text-white" : "text-muted hover:bg-surface-2")}>
          <Icon className="size-4" />{label}</Link>)}
      </nav>
      <p className="mt-4 hidden px-3 text-xs text-muted lg:block">All trip times use IST.</p>
    </aside>
    <div className="min-w-0">{children}</div>
  </div>;
}
