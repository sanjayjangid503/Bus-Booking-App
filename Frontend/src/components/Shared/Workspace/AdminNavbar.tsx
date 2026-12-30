"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/Shared/UI/Button";
import { adminAccount, type AdminProfile } from "@/features/auth/admin-auth";
import { useAdminAction } from "@/shared/utils/use-admin-action";

export function AdminNavbar({ user, superPanel = false }: { user: AdminProfile; superPanel?: boolean }) {
  const logout = useAdminAction();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4">
        <Link href={superPanel ? "/super-admin/dashboard" : "/admin/dashboard"} className="flex items-center gap-2 font-extrabold">
          <ShieldCheck className="size-6 shrink-0 text-brand" aria-hidden /> {superPanel ? "BusGo Super Admin" : "BusGo Admin"}
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <Link href={superPanel ? "/super-admin/profile" : "/admin/profile"} className="hidden truncate text-sm font-semibold sm:block">{user.name}</Link>
          <Button type="button" variant="secondary" size="sm" loading={logout.busy}
            onClick={() => void logout.run(adminAccount.logout)}>Sign out</Button>
        </div>
      </div>
      {logout.error && <p role="alert" className="mx-auto max-w-7xl px-4 pb-3 text-sm text-danger">{logout.error}</p>}
    </header>
  );
}
