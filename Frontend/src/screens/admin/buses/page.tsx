"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { adminGet, adminSave, arrivalTime, type AdminBus, type Listing } from "@/shared/api/admin";
import { formatINR } from "@/shared/utils/format";
import { useQuery } from "@/shared/utils/hooks";
import { Button } from "@/components/Shared/UI/Button";
import { Input, Select } from "@/components/Shared/UI/Field";
import { BusEditor } from "@/components/Admin/Fleet/BusEditor";
import { Heading, Panel, QueryFeedback, Pager, ConfirmAction, tableClass } from "@/components/Shared/Workspace/Shared";
export default function BusesPage() {
  const [page, setPage] = useState(1), [q, setQ] = useState(""), [active, setActive] = useState("");
  const [editing, setEditing] = useState<AdminBus | "new" | null>(null);
  const [toggle, setToggle] = useState<AdminBus | null>(null);
  const query = useQuery("admin-buses:" + JSON.stringify({page,q,active}), () => adminGet<Listing<AdminBus>>("/buses", {page,q,active}));
  return <>
    <Heading title="Buses & schedules" description="Manage your fleet, fares, seat layouts and operating dates." action={<Button onClick={() => setEditing("new")}><Plus className="size-4" />Add bus</Button>} />
    {editing && <div className="mb-6"><BusEditor key={editing === "new" ? "new" : editing._id} bus={editing === "new" ? undefined : editing} done={query.refetch} close={() => setEditing(null)} /></div>}
    <Panel><div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]"><Input label="Search buses" placeholder="Operator or registration" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} /><Select label="Availability" value={active} onChange={e => { setActive(e.target.value); setPage(1); }}><option value="">All buses</option><option value="true">Active</option><option value="false">Inactive</option></Select></div>
      <QueryFeedback {...query} retry={query.refetch} />
      {!query.loading && !query.error && <><div className="overflow-x-auto"><table className={tableClass}><thead><tr><th>Bus</th><th>Route / schedule (IST)</th><th>Capacity / fare</th><th>Status</th><th>Actions</th></tr></thead><tbody>{query.data?.items.map(bus => <tr key={bus._id}>
        <td><p className="font-semibold">{bus.operator}</p><p className="text-xs text-muted">{bus.busNumber}</p></td>
        <td>{bus.route?.from ?? "Missing route"} → {bus.route?.to}<p className="text-xs text-muted">{bus.departureTime} – {arrivalTime(bus.departureTime, bus.route?.duration ?? 0)}</p></td>
        <td>{bus.totalSeats} seats<p className="font-semibold">{formatINR(bus.fare)}</p></td>
        <td>{bus.isActive && bus.route?.isActive !== false ? "Active" : "Inactive"}</td>
        <td><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing(bus)}>Edit</Button><Button size="sm" variant="secondary" onClick={() => setToggle(bus)}>{bus.isActive ? "Deactivate" : "Activate"}</Button></div></td>
      </tr>)}</tbody></table></div>{!query.data?.items.length && <p className="py-10 text-center text-muted">No buses found. Add a bus or adjust your search.</p>}<Pager pagination={query.data?.pagination} onChange={setPage} /></>}
    </Panel>
    {toggle && <ConfirmAction title={toggle.isActive ? "Deactivate bus?" : "Activate bus?"} description="This changes availability for new bookings. Existing tickets remain valid." action={() => adminSave("/buses/" + toggle._id, { ...toggle, route: toggle.route._id, isActive: !toggle.isActive })} done={query.refetch} onClose={() => setToggle(null)} />}
  </>;
}
