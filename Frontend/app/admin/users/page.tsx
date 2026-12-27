"use client";
import { useState } from "react";
import { adminGet, adminSave, type AdminUser, type Listing } from "@/lib/admin";
import { useQuery } from "@/lib/hooks";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { BookingsTable } from "@/components/admin/BookingsTable";
import { Heading, Panel, QueryFeedback, Pager, ConfirmAction, tableClass } from "@/components/admin/Shared";
export default function UsersPage() {
  const [q, setQ] = useState(""), [page, setPage] = useState(1), [blocked, setBlocked] = useState("");
  const [history, setHistory] = useState<AdminUser | null>(null), [toggle, setToggle] = useState<AdminUser | null>(null);
  const query = useQuery("admin-users:" + JSON.stringify({q,page,blocked}), () => adminGet<Listing<AdminUser>>("/users", {q,page,blocked}));
  return <>
    <Heading title="Users" description="Manage account access and view customer booking history." />
    <Panel><div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]"><Input label="Search users" placeholder="Name or email" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} /><Select label="Account access" value={blocked} onChange={e => { setBlocked(e.target.value); setPage(1); }}><option value="">All accounts</option><option value="false">Active</option><option value="true">Blocked</option></Select></div>
      <QueryFeedback {...query} retry={query.refetch} />
      {!query.loading && !query.error && <><div className="overflow-x-auto"><table className={tableClass}><thead><tr><th>User</th><th>Joined</th><th>Role</th><th>Access</th><th>Actions</th></tr></thead><tbody>{query.data?.items.map(user => <tr key={user._id}>
        <td><p className="font-semibold">{user.name}</p><p className="text-xs text-muted">{user.email}</p></td><td>{formatDate(user.createdAt)}</td><td>{user.role}</td><td>{user.isBlocked ? "Blocked" : "Active"}</td><td><div className="flex gap-2"><Button variant="secondary" size="sm" onClick={() => setHistory(user)}>History</Button>{user.role !== "ADMIN" && <Button variant="secondary" size="sm" onClick={() => setToggle(user)}>{user.isBlocked ? "Unblock" : "Block"}</Button>}</div></td>
      </tr>)}</tbody></table></div>{!query.data?.items.length && <p className="py-10 text-center text-muted">No users found.</p>}<Pager pagination={query.data?.pagination} onChange={setPage} /></>}
    </Panel>
    {history && <section className="mt-8"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Booking history · {history.name}</h2><Button variant="secondary" size="sm" onClick={() => setHistory(null)}>Close history</Button></div><BookingsTable key={history._id} userId={history._id} /></section>}
    {toggle && <ConfirmAction title={toggle.isBlocked ? "Unblock account?" : "Block account?"} description={toggle.isBlocked ? "This user will be able to sign in again." : "This user will lose access to protected APIs, including existing sessions. Existing bookings remain valid."} action={() => adminSave("/users/" + toggle._id, { isBlocked: !toggle.isBlocked })} done={query.refetch} onClose={() => setToggle(null)} />}
  </>;
}
