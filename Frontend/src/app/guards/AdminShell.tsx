"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { adminAccount, adminToken, type AdminProfile } from "@/features/auth/admin-auth";
import { useHydrated, useQuery } from "@/shared/utils/hooks";
import { QueryFeedback } from "@/components/Shared/Workspace/Shared";
import { AdminNavbar } from "@/components/Shared/Workspace/AdminNavbar";
import { SuperNavigation } from "@/components/SuperAdmin/Navigation/SuperNavigation";
import { AdminSidebar } from "@/components/Admin/Navigation/AdminSidebar";
import { AdminProfileContext } from "@/components/Shared/Workspace/AdminProfileContext";

function AdminWorkspace({ user, pathname, children }: { user: AdminProfile; pathname: string; children: ReactNode }) {
  const [profile, setProfile] = useState(user);
  return (
    <AdminProfileContext.Provider value={{ profile, setProfile }}>
      <AdminNavbar user={profile} superPanel={pathname.startsWith("/super-admin/")} />
      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {pathname.startsWith("/super-admin/") ? <SuperNavigation pathname={pathname}/> : <AdminSidebar pathname={pathname} />}
        <div className="min-w-0">{children}</div>
      </div>
    </AdminProfileContext.Provider>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const ready = useHydrated();
  const token = adminToken.useValue();
  const pathname = usePathname();
  const router = useRouter();
  const session = useQuery(token ? token + ":" + pathname : null, adminAccount.session);

  useEffect(() => {
    if (ready && !token) router.replace(pathname.startsWith("/super-admin/") ? "/super-admin/login" : "/admin/login");
  }, [ready, token, router, pathname]);

  if (!ready || !token) return <p className="p-8 text-muted" role="status">Checking administrator access...</p>;
  if (session.loading || session.error || !session.data) {
    return <div className="p-8"><QueryFeedback loading={session.loading} error={session.error} retry={session.refetch} /></div>;
  }
  if (pathname.startsWith("/super-admin/") && session.data.user.role !== "SUPER_ADMIN") return <p role="alert" className="p-8">Super Admin access required. <a href="/super-admin/login">Sign in</a></p>;
  return <AdminWorkspace user={session.data.user} pathname={pathname}>{children}</AdminWorkspace>;
}
