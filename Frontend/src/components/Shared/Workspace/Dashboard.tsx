"use client";
import Link from "next/link";
import { BusFront, Ticket, Users, IndianRupee } from "lucide-react";
import { adminGet, type Dashboard } from "@/shared/api/admin";
import { governance } from "@/shared/api/governance";
import { formatINR, formatDate } from "@/shared/utils/format";
import { useQuery } from "@/shared/utils/hooks";
import { Heading, Panel, QueryFeedback, tableClass } from "@/components/Shared/Workspace/Shared";
import { StatusBadge } from "@/components/Shared/Booking/StatusBadge";
export default function WorkspaceDashboard({ scope = "admin" }: { scope?: "admin" | "super-admin" }) {
  const query = useQuery(scope + "-dashboard", () =>
    scope === "super-admin" ? governance<Dashboard>("/dashboard") : adminGet<Dashboard>("/dashboard"),
  );
  const data = query.data;
  return <>
    <Heading title="Overview" description="Your bus booking business at a glance." />
    <QueryFeedback {...query} retry={query.refetch} />
    {!query.loading && !query.error && data && <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Bookings", value: data.bookings, icon: Ticket }, { label: "Users", value: data.users, icon: Users }, { label: "Buses", value: data.buses, icon: BusFront }, { label: "Booking value", value: formatINR(data.bookingValue), icon: IndianRupee }].map(({ label, value, icon: Icon }) =>
          <Panel key={label}><Icon className="mb-4 size-6 text-brand" /><p className="text-sm text-muted">{label}</p><p className="mt-1 text-2xl font-extrabold">{value}</p></Panel>)}
      </div>
      <div className="mb-6 rounded-2xl bg-brand-soft p-4 text-sm"><strong>Collected revenue: unavailable.</strong> {data.revenueDefinition}</div>
      <Panel><h2 className="font-bold">Bookings over the last 30 days</h2><p className="mt-1 text-xs text-muted">All statuses · creation date in UTC</p>
        <div className="mt-6 flex h-44 items-end gap-1" role="img" aria-label={"Daily bookings: " + data.trends.map(t => t.date + ": " + t.count).join(", ")}>
          {data.trends.map(t => <div key={t.date} className="group relative flex h-full min-w-0 flex-1 items-end">
            <div title={t.date + ": " + t.count + " bookings"} className="w-full rounded-t bg-brand/80 hover:bg-brand" style={{ height: Math.max(2, t.count / Math.max(1, ...data.trends.map(p => p.count)) * 100) + "%" }} />
          </div>)}
        </div><div className="mt-2 flex justify-between text-xs text-muted"><span>{data.trends[0]?.date}</span><span>{data.trends.at(-1)?.date}</span></div>
        <details className="mt-4 text-sm"><summary className="cursor-pointer text-brand">View daily counts</summary><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{data.trends.map(t => <span key={t.date}>{t.date}: {t.count}</span>)}</div></details>
      </Panel>
      <div className="mt-6"><Panel><div className="mb-4 flex justify-between"><h2 className="font-bold">Recent bookings</h2><Link href="/admin/bookings" className="text-sm font-semibold text-brand">View all</Link></div>
        <div className="overflow-x-auto"><table className={tableClass}><thead><tr><th>Booking</th><th>Customer</th><th>Travel date</th><th>Status</th><th>Amount</th></tr></thead><tbody>
          {data.recent.map(b => <tr key={b._id}><td className="font-semibold">{b.bookingNumber}</td><td>{b.user?.name ?? "Deleted user"}</td><td>{formatDate(b.travelDate)}</td><td><StatusBadge status={b.status} /></td><td>{formatINR(b.totalAmount)}</td></tr>)}
        </tbody></table></div>{!data.recent.length && <p className="py-8 text-center text-muted">No bookings yet.</p>}
      </Panel></div>
    </>}
  </>;
}
