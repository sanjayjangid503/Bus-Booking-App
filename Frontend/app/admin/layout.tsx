import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p className="p-8">Loading admin panel...</p>}><AdminShell>{children}</AdminShell></Suspense>;
}
