"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { adminGet, adminSave, type AdminRoute, type Listing } from "@/shared/api/admin";
import { useQuery } from "@/shared/utils/hooks";
import { formatDuration } from "@/shared/utils/format";
import { Button } from "@/components/Shared/UI/Button";
import { Input } from "@/components/Shared/UI/Field";
import { RouteEditor } from "@/components/Admin/Routes/RouteEditor";
import { Heading, Panel, QueryFeedback, Pager, ConfirmAction, tableClass } from "@/components/Shared/Workspace/Shared";
export default function RoutesPage() {
  const [q, setQ] = useState(""), [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminRoute | "new" | null>(null);
  const [toggle, setToggle] = useState<AdminRoute | null>(null);
  const query = useQuery("admin-routes:" + q + ":" + page, () => adminGet<Listing<AdminRoute>>("/routes", {q,page}));
  return <>
    <Heading title="Routes" description="Manage destinations, journey duration, boarding points and stops." action={<Button onClick={() => setEditing("new")}><Plus className="size-4" />Add route</Button>} />
    {editing && <div className="mb-6"><RouteEditor key={editing === "new" ? "new" : editing._id} route={editing === "new" ? undefined : editing} done={query.refetch} close={() => setEditing(null)} /></div>}
    <Panel><div className="mb-5"><Input label="Search routes" placeholder="Origin or destination" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} /></div><QueryFeedback {...query} retry={query.refetch} />
      {!query.loading && !query.error && <><div className="overflow-x-auto"><table className={tableClass}><thead><tr><th>Route</th><th>Duration</th><th>Stops</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        {query.data?.items.map(route => <tr key={route._id}><td className="font-semibold">{route.from} → {route.to}</td><td>{formatDuration(route.duration)}</td><td>{route.stopes.length}</td><td>{route.isActive ? "Active" : "Inactive"}</td><td><div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing(route)}>Edit</Button><Button size="sm" variant="secondary" onClick={() => setToggle(route)}>{route.isActive ? "Deactivate" : "Activate"}</Button></div></td></tr>)}
      </tbody></table></div>{!query.data?.items.length && <p className="py-10 text-center text-muted">No routes found.</p>}<Pager pagination={query.data?.pagination} onChange={setPage} /></>}
    </Panel>
    {toggle && <ConfirmAction title={toggle.isActive ? "Deactivate route?" : "Activate route?"} description="This changes availability for all buses on this route. Existing tickets remain valid." action={() => adminSave("/routes/" + toggle._id, { ...toggle, isActive: !toggle.isActive })} done={query.refetch} onClose={() => setToggle(null)} />}
  </>;
}
