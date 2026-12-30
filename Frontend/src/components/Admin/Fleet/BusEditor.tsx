"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { adminGet, adminSave, arrivalTime, type AdminBus, type AdminRoute, type Listing } from "@/shared/api/admin";
import { useQuery } from "@/shared/utils/hooks";
import { errorMessage } from "@/shared/api/api";
import { BUS_TYPES } from "@/shared/utils/format";
import { Button } from "@/components/Shared/UI/Button";
import { Input, Select } from "@/components/Shared/UI/Field";
import { ErrorBanner } from "@/components/Shared/UI/Feedback";
import { Panel, TextArea, Pager, QueryFeedback } from "@/components/Shared/Workspace/Shared";

export function BusEditor({ bus, done, close }: { bus?: AdminBus; done: () => void; close: () => void }) {
  const [route, setRoute] = useState<AdminRoute | undefined>(bus?.route as AdminRoute | undefined);
  const [routeSearch, setRouteSearch] = useState("");
  const [routePage, setRoutePage] = useState(1);
  const [draft, setDraft] = useState({
    operator: bus?.operator ?? "", busNumber: bus?.busNumber ?? "", busType: bus?.busType ?? "AC_SEATER",
    totalSeats: bus?.totalSeats ?? 4, fare: bus?.fare ?? 850, departureTime: bus?.departureTime ?? "08:00",
    isActive: bus?.isActive ?? true, operatingDays: bus?.operatingDays ?? [0,1,2,3,4,5,6],
  });
  const [layout, setLayout] = useState(bus ? bus.seatLayout.map(row => row.map(s => s || "_").join(",")).join("\n") : "1,2,_,3,4");
  const [amenities, setAmenities] = useState(bus?.amenities?.join(", ") ?? "");
  const [dates, setDates] = useState(bus?.unavailableDates?.join("\n") ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const routes = useQuery("route-options:" + routeSearch + ":" + routePage, () => adminGet<Listing<AdminRoute>>("/routes", { q: routeSearch, page: routePage, limit: 5 }));
  const seats = layout.trim().split("\n").map(row => row.split(",").map(s => s.trim() === "_" ? "" : s.trim()));
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!route) return setError("Select a route.");
    const labels = seats.flat().filter(Boolean);
    if (labels.length !== draft.totalSeats || new Set(labels).size !== labels.length) return setError("Capacity must match the number of unique seat labels.");
    if (!draft.operatingDays.length) return setError("Select at least one operating day.");
    setBusy(true);
    try {
      await adminSave("/buses" + (bus ? "/" + bus._id : ""), {
        ...draft, route: route._id, seatLayout: seats,
        amenities: amenities.split(",").map(s => s.trim()).filter(Boolean),
        unavailableDates: dates.split(/\s+/).filter(Boolean),
      }, !bus);
      toast.success(bus ? "Bus updated" : "Bus created"); done(); close();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <Panel><form onSubmit={submit} className="space-y-5">
    <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{bus ? "Edit bus & schedule" : "Add bus & schedule"}</h2><Button type="button" variant="secondary" size="sm" disabled={busy} onClick={close}>Close</Button></div>
    {bus && <p className="text-sm text-muted">Booking history protects bus identity, departure time, route and seat layout. Fare changes apply to new bookings and must wait until active seat holds expire.</p>}
    {error && <ErrorBanner message={error} />}
    <fieldset disabled={busy} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Operator" required maxLength={120} value={draft.operator} onChange={e => setDraft({ ...draft, operator: e.target.value })} />
        <Input label="Registration number" required maxLength={30} value={draft.busNumber} onChange={e => setDraft({ ...draft, busNumber: e.target.value })} />
        <Select label="Bus type" value={draft.busType} onChange={e => setDraft({ ...draft, busType: e.target.value as AdminBus["busType"] })}>{BUS_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</Select>
        <Input label="Fare per seat (INR)" type="number" min={0} max={100000} step="0.01" required value={draft.fare} onChange={e => setDraft({ ...draft, fare: Number(e.target.value) })} />
      </div>
      <div className="rounded-2xl border border-border p-4">
        <p className="mb-3 text-sm font-semibold">Selected route: {route ? route.from + " → " + route.to : "None"}</p>
        <Input label="Find route" placeholder="Search origin or destination" value={routeSearch} onChange={e => { setRouteSearch(e.target.value); setRoutePage(1); }} />
        <div className="mt-3"><QueryFeedback {...routes} retry={routes.refetch} /></div>
        {!routes.loading && !routes.error && <div className="mt-3 flex flex-wrap gap-2">{routes.data?.items.map(r => <Button type="button" key={r._id} size="sm" variant={route?._id === r._id ? "primary" : "secondary"} onClick={() => setRoute(r)}>{r.from} → {r.to}{r.isActive === false ? " (inactive)" : ""}</Button>)}</div>}
        {!routes.loading && !routes.data?.items.length && <p className="mt-3 text-sm text-muted">No routes found. Add a route in Route management first.</p>}
        <Pager pagination={routes.data?.pagination} onChange={setRoutePage} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Departure time (IST)" type="time" required value={draft.departureTime} onChange={e => setDraft({ ...draft, departureTime: e.target.value })} />
        <Input label="Arrival (from route duration)" readOnly value={route && draft.departureTime ? arrivalTime(draft.departureTime, route.duration) + " IST" : "Select a route"} />
        <Input label="Seat capacity" type="number" min={1} max={100} required value={draft.totalSeats} onChange={e => setDraft({ ...draft, totalSeats: Number(e.target.value) })} />
        <Input label="Amenities (comma separated)" value={amenities} onChange={e => setAmenities(e.target.value)} placeholder="Wi-Fi, Charging, Water" />
      </div>
      <TextArea label="Seat layout" hint="One row per line, comma-separated labels. Use _ for an aisle. Example: 1,2,_,3,4" required value={layout} onChange={e => setLayout(e.target.value)} />
      <div aria-label="Seat layout preview" className="w-fit space-y-1 rounded-2xl bg-surface-2 p-3">{seats.slice(0,100).map((row,i) => <div key={i} className="flex gap-1">{row.slice(0,10).map((s,j) => <span key={j} className={"flex size-9 items-center justify-center rounded text-xs font-bold " + (s ? "border border-brand/30 bg-brand-soft text-brand" : "")}>{s}</span>)}</div>)}</div>
      <fieldset><legend className="mb-2 text-xs font-semibold uppercase text-muted">Operating days</legend><div className="flex flex-wrap gap-4">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((day,i) => <label key={day} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.operatingDays.includes(i)} onChange={e => setDraft({ ...draft, operatingDays: e.target.checked ? [...draft.operatingDays,i] : draft.operatingDays.filter(d => d !== i) })} />{day}</label>)}</div></fieldset>
      <TextArea label="Unavailable dates" hint="One YYYY-MM-DD date per line. Existing confirmed tickets remain valid; these dates prevent new bookings." value={dates} onChange={e => setDates(e.target.value)} />
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.isActive} onChange={e => setDraft({ ...draft, isActive: e.target.checked })} />Active for new bookings</label>
    </fieldset>
    <Button type="submit" loading={busy}>Save bus</Button>
  </form></Panel>;
}
