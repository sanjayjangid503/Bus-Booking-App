"use client";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { adminSave, type AdminRoute } from "@/shared/api/admin";
import { errorMessage } from "@/shared/api/api";
import { Button } from "@/components/Shared/UI/Button";
import { Input } from "@/components/Shared/UI/Field";
import { ErrorBanner } from "@/components/Shared/UI/Feedback";
import { Panel, TextArea } from "@/components/Shared/Workspace/Shared";
export function RouteEditor({ route, done, close }: { route?: AdminRoute; done: () => void; close: () => void }) {
  const [draft, setDraft] = useState({ from: route?.from ?? "", to: route?.to ?? "", duration: route?.duration ?? 360, isActive: route?.isActive ?? true, stopes: route?.stopes ?? [] });
  const [boarding, setBoarding] = useState(route?.boardingPoints?.join("\n") ?? "");
  const [dropping, setDropping] = useState(route?.droppingPoints?.join("\n") ?? "");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await adminSave("/routes" + (route ? "/" + route._id : ""), { ...draft, boardingPoints: boarding.split("\n").map(s => s.trim()).filter(Boolean), droppingPoints: dropping.split("\n").map(s => s.trim()).filter(Boolean) }, !route);
      toast.success("Route saved"); done(); close();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <Panel><form onSubmit={submit} className="space-y-5">
    <div className="flex justify-between"><h2 className="text-lg font-bold">{route ? "Edit route" : "Add route"}</h2><Button type="button" variant="secondary" size="sm" disabled={busy} onClick={close}>Close</Button></div>
    {error && <ErrorBanner message={error} />}
    <fieldset disabled={busy} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Origin" required maxLength={120} value={draft.from} onChange={e => setDraft({ ...draft, from: e.target.value })} />
        <Input label="Destination" required maxLength={120} value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })} />
        <Input label="Journey duration (minutes)" type="number" min={1} max={4320} required value={draft.duration} onChange={e => setDraft({ ...draft, duration: Number(e.target.value) })} hint="Arrival time is calculated using this duration and each bus's departure time." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2"><TextArea label="Boarding points" hint="One location per line." value={boarding} onChange={e => setBoarding(e.target.value)} /><TextArea label="Dropping points" hint="One location per line." value={dropping} onChange={e => setDropping(e.target.value)} /></div>
      <div><h3 className="mb-3 text-sm font-bold">Intermediate stops (IST)</h3><div className="space-y-3">
        {draft.stopes.map((stop, i) => <div key={i} className="grid gap-3 rounded-2xl border border-border p-3 sm:grid-cols-[1fr_130px_130px_auto]">
          <Input label="City" required value={stop.city} onChange={e => setDraft({ ...draft, stopes: draft.stopes.map((s,j) => j === i ? { ...s, city: e.target.value } : s) })} />
          <Input label="Arrival" type="time" required value={stop.arrival} onChange={e => setDraft({ ...draft, stopes: draft.stopes.map((s,j) => j === i ? { ...s, arrival: e.target.value } : s) })} />
          <Input label="Departure" type="time" required value={stop.departure} onChange={e => setDraft({ ...draft, stopes: draft.stopes.map((s,j) => j === i ? { ...s, departure: e.target.value } : s) })} />
          <Button type="button" variant="secondary" size="sm" onClick={() => setDraft({ ...draft, stopes: draft.stopes.filter((_,j) => j !== i) })}>Remove</Button>
        </div>)}
      </div><Button type="button" variant="secondary" size="sm" className="mt-3" disabled={draft.stopes.length >= 50} onClick={() => setDraft({ ...draft, stopes: [...draft.stopes, { city: "", arrival: "12:00", departure: "12:10" }] })}>Add stop</Button></div>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={draft.isActive} onChange={e => setDraft({ ...draft, isActive: e.target.checked })} />Route active for new bookings</label>
      {route && <p className="text-sm text-muted">Routes with booking history or active seat holds can only have their availability changed. Create a new route to change journey details.</p>}
    </fieldset><Button type="submit" loading={busy}>Save route</Button>
  </form></Panel>;
}
