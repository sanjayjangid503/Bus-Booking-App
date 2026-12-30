import { Suspense,type ReactNode } from "react";
import { AdminShell } from "@/app/guards/AdminShell";
export default function Layout({children}:{children:ReactNode}) {
  return <Suspense fallback={<p role="status">Checking access...</p>}><AdminShell>{children}</AdminShell></Suspense>;
}
