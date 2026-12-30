
"use client";

import { useState } from "react";
import { adminGet, adminSave, type AdminUser, type Listing } from "@/shared/api/admin";
import { useQuery } from "@/shared/utils/hooks";
import { formatDate } from "@/shared/utils/format";
import { Button } from "@/components/Shared/UI/Button";
import { Input, Select } from "@/components/Shared/UI/Field";
import { Badge } from "@/components/Shared/UI/Feedback";
import { BookingsTable } from "@/components/Admin/Bookings/BookingsTable";
import { AdminTable } from "@/components/Shared/Workspace/AdminTable";
import { ConfirmAction, Pager, Panel, QueryFeedback } from "@/components/Shared/Workspace/Shared";

const roles = { USER: "Customer", ADMIN: "Admin", SUPER_ADMIN: "Super Admin" };

export function UserDirectory() {
  const [filters, setFilters] = useState({ q: "", blocked: "", role: "", page: 1 });
  const [history, setHistory] = useState<AdminUser | null>(null);
  const [toggle, setToggle] = useState<AdminUser | null>(null);
  const query = useQuery(JSON.stringify(filters), () => adminGet<Listing<AdminUser>>("/users", filters));

  function filter(key: "q" | "blocked" | "role", value: string) {
    setFilters(current => ({ ...current, [key]: value, page: 1 }));
  }

  return (
    <>
      <Panel>
        <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_160px]">
          <Input label="Search users" placeholder="Name or email" value={filters.q} maxLength={120}
            onChange={event => filter("q", event.target.value)} />
          <Select label="Role" value={filters.role} onChange={event => filter("role", event.target.value)}>
            <option value="">All roles</option>
            {Object.entries(roles).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
          </Select>
          <Select label="Account access" value={filters.blocked} onChange={event => filter("blocked", event.target.value)}>
            <option value="">All accounts</option><option value="false">Active</option><option value="true">Blocked</option>
          </Select>
        </div>
        <QueryFeedback loading={query.loading} error={query.error} retry={query.refetch} />
        {!query.loading && !query.error && (
          <>
            {query.data?.items.length ? (
              <AdminTable label="User accounts" columns={["User", "Joined", "Role", "Access", "Actions"]}>
                {query.data.items.map(user => (
                  <tr key={user._id}>
                    <td><p className="font-semibold">{user.name}</p><p className="text-xs text-muted">{user.email}</p></td>
                    <td>{user.createdAt ? formatDate(user.createdAt) : "Unavailable"}</td>
                    <td>{roles[user.role ?? "USER"]}</td>
                    <td><Badge tone={user.isBlocked ? "danger" : "success"}>{user.isBlocked ? "Blocked" : "Active"}</Badge></td>
                    <td>
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setHistory(user)}>History</Button>
                        {(!user.role || user.role === "USER") && (
                          <Button variant="secondary" size="sm" onClick={() => setToggle(user)}>
                            {user.isBlocked ? "Unblock" : "Block"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </AdminTable>
            ) : <p className="py-10 text-center text-muted">No users match these filters.</p>}
            <Pager pagination={query.data?.pagination} onChange={page => setFilters(current => ({ ...current, page }))} />
          </>
        )}
      </Panel>
      {history && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Booking history for {history.name}</h2>
            <Button variant="secondary" size="sm" onClick={() => setHistory(null)}>Close history</Button>
          </div>
          <BookingsTable key={history._id} userId={history._id} />
        </section>
      )}
      {toggle && (
        <ConfirmAction title={toggle.isBlocked ? "Unblock account?" : "Block account?"}
          description={toggle.isBlocked ? "This user will be able to sign in again." : "This user will lose access to protected APIs. Existing bookings remain valid."}
          action={() => adminSave("/users/" + toggle._id, { isBlocked: !toggle.isBlocked })}
          done={() => {
            if (filters.page > 1 && filters.blocked && query.data?.items.length === 1) {
              setFilters(current => ({ ...current, page: current.page - 1 }));
            }
            query.refetch();
          }}
          onClose={() => setToggle(null)} />
      )}
    </>
  );
}
