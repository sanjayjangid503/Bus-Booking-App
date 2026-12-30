"use client";
import { useState } from "react";
import { adminGet, adminSave, type AdminBooking, type Listing } from "@/shared/api/admin";
import { useQuery } from "@/shared/utils/hooks";
import { formatDate, formatINR } from "@/shared/utils/format";
import { Button } from "@/components/Shared/UI/Button";
import { Input, Select } from "@/components/Shared/UI/Field";
import { Modal } from "@/components/Shared/UI/Modal";
import { StatusBadge } from "@/components/Shared/Booking/StatusBadge";
import { Panel, QueryFeedback, Pager, ConfirmAction, tableClass } from "@/components/Shared/Workspace/Shared";
export function BookingsTable({ userId }: { userId?: string }) {
  const [q, setQ] = useState(""), [page, setPage] = useState(1);
  const [status, setStatus] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [detail, setDetail] = useState<AdminBooking | null>(null);
  const [change, setChange] = useState<{ booking: AdminBooking; status: string } | null>(null);
  const filters = { q,page,status,from,to,user:userId };
  const query = useQuery("admin-bookings:" + JSON.stringify(filters), () => adminGet<Listing<AdminBooking>>("/bookings", filters));
  return <Panel><div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <Input label="Search bookings" placeholder="Booking, customer, email or bus" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
    <Select label="Status" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["PENDING","CONFIRMED","CANCELLED","COMPLETED"].map(s => <option key={s}>{s}</option>)}</Select>
    <Input label="Travel date from" type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1); }} />
    <Input label="Travel date to" type="date" min={from || undefined} value={to} onChange={e => { setTo(e.target.value); setPage(1); }} />
  </div><QueryFeedback {...query} retry={query.refetch} />
  {!query.loading && !query.error && <><div className="overflow-x-auto"><table className={tableClass}><thead><tr><th>Booking / customer</th><th>Trip</th><th>Seats / amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>
    {query.data?.items.map(b => <tr key={b._id}>
      <td><p className="font-semibold">{b.bookingNumber}</p><p>{b.user?.name ?? "Deleted user"}</p><p className="text-xs text-muted">{b.user?.email}</p></td>
      <td>{b.bus?.route?.from ?? "Missing trip"} → {b.bus?.route?.to}<p className="text-xs text-muted">{b.bus?.busNumber} · {formatDate(b.travelDate)}</p></td>
      <td>{b.seats.join(", ")}<p className="font-semibold">{formatINR(b.totalAmount)}</p></td>
      <td><StatusBadge status={b.status} /></td>
      <td><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => setDetail(b)}>Details</Button>
        {b.status === "PENDING" && <Button size="sm" variant="secondary" onClick={() => setChange({ booking:b,status:"CONFIRMED" })}>Confirm</Button>}
        {b.status === "CONFIRMED" && <Button size="sm" variant="secondary" onClick={() => setChange({ booking:b,status:"COMPLETED" })}>Complete</Button>}
        {(b.status === "PENDING" || b.status === "CONFIRMED") && <Button size="sm" variant="secondary" onClick={() => setChange({ booking:b,status:"CANCELLED" })}>Cancel</Button>}
      </div></td>
    </tr>)}
  </tbody></table></div>{!query.data?.items.length && <p className="py-10 text-center text-muted">No bookings match these filters.</p>}<Pager pagination={query.data?.pagination} onChange={setPage} /></>}
  {detail && <Modal open onClose={() => setDetail(null)} title={detail.bookingNumber}>
    <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
      <p><strong>Customer:</strong> {detail.user?.name} · {detail.user?.email}</p>
      <p><strong>Trip:</strong> {detail.bus?.route?.from} → {detail.bus?.route?.to}, {formatDate(detail.travelDate)}</p>
      <p><strong>Bus:</strong> {detail.bus?.operator} · {detail.bus?.busNumber}</p>
      <StatusBadge status={detail.status} />
      <div><h3 className="mb-2 font-semibold text-fg">Passengers</h3>{detail.passengers.map(p => <p key={p.seat} className="border-b border-border py-2">{p.name} · {p.age} years · {p.gender} · Seat {p.seat}</p>)}</div>
      <p><strong>Booking amount:</strong> {formatINR(detail.totalAmount)}</p>
      <div className="rounded-xl bg-surface-2 p-3"><strong>Payment: not tracked.</strong><p>No payment transaction or refund record is available. Cancelling releases seats and does not process a refund.</p></div>
    </div>
  </Modal>}
  {change && <ConfirmAction title={"Set booking to " + change.status.toLowerCase() + "?"}
    description={change.status === "CANCELLED" ? "This releases reserved seats. No refund will be processed. This action cannot be undone." : change.status === "COMPLETED" ? "Only trips whose scheduled arrival has passed can be completed. This action cannot be undone." : "Confirmation requires the original seat reservations to remain intact."}
    action={() => adminSave("/bookings/" + change.booking._id + "/status", { status: change.status })}
    done={() => { query.refetch(); setDetail(null); }} onClose={() => setChange(null)} />}
  </Panel>;
}
