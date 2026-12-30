
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

export function AdminAuthCard({ title, description, children }: {
  title: string; description: string; children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="mb-5 flex items-center gap-2 font-bold text-brand">
          <ShieldCheck className="size-5" aria-hidden /> BusGo Admin
        </div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="mb-6 mt-2 text-sm text-muted">{description}</p>
        {children}
      </div>
      <Link href="/" className="mt-5 inline-block text-sm font-semibold text-brand">Back to BusGo</Link>
    </div>
  );
}
