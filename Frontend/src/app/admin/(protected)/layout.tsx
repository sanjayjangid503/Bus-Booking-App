
import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/app/guards/AdminShell";

export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8" role="status">Loading admin panel...</p>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
