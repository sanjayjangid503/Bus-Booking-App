import Link from "next/link";

const sections = [
  ["dashboard","Dashboard"],["admins","Administrators"],["users","Users"],["roles","Roles & permissions"],
  ["audit-logs","Audit logs"],["profile","Profile"],["settings","Settings"],
];
export function SuperNavigation({pathname}:{pathname:string}) {
  return <nav aria-label="Super Admin navigation" className="flex gap-1 overflow-auto rounded-2xl border border-border bg-surface p-2 lg:flex-col lg:self-start">
    {sections.map(([slug,label]) => <Link key={slug} href={"/super-admin/"+slug}
      aria-current={pathname.endsWith("/"+slug) ? "page" : undefined}
      className="shrink-0 rounded-xl px-3 py-3 text-sm font-semibold hover:bg-surface-2 aria-[current=page]:bg-brand aria-[current=page]:text-white">{label}</Link>)}
  </nav>;
}
