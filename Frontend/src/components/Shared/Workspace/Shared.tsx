"use client";
import { useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/Shared/UI/Button";
import { Modal } from "@/components/Shared/UI/Modal";
import { ErrorBanner, Skeleton } from "@/components/Shared/UI/Feedback";
import { errorMessage } from "@/shared/api/api";
import type { Pagination } from "@/shared/utils/types";
export function Heading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <header className="mb-6 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-muted">{description}</p></div>{action}</header>;
}
export function Panel({ children }: { children: ReactNode }) {
  return <section className="rounded-3xl border border-border bg-surface p-5 shadow-card sm:p-6">{children}</section>;
}
export function QueryFeedback({ loading, error, retry }: { loading: boolean; error?: string; retry: () => void }) {
  if (error) return <ErrorBanner message={error} action={<Button type="button" size="sm" onClick={retry}>Retry</Button>} />;
  if (loading) return <div role="status" aria-label="Loading records"><Skeleton className="h-48 rounded-2xl" /></div>;
  return null;
}
export function Pager({ pagination, onChange }: { pagination?: Pagination; onChange: (page: number) => void }) {
  if (!pagination) return null;
  const { page, total, totalPages } = pagination;
  return <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
    <span>{total} records · Page {page} of {Math.max(1, totalPages)}</span>
    <div className="flex gap-2"><Button type="button" size="sm" variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <Button type="button" size="sm" variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</Button></div>
  </div>;
}
export function TextArea({ label, hint, ...props }: ComponentProps<"textarea"> & { label: string; hint?: string }) {
  return <label className="block text-xs font-semibold uppercase tracking-wide text-muted">{label}
    <textarea {...props} className="mt-2 min-h-24 w-full rounded-xl border border-border bg-surface p-3 font-mono text-sm normal-case tracking-normal text-fg focus:outline-none focus:ring-2 focus:ring-brand/30" />
    {hint && <span className="mt-1 block text-xs font-normal normal-case tracking-normal">{hint}</span>}</label>;
}
export function ConfirmAction({ title, description, action, done, onClose }: { title: string; description: string; action: () => Promise<unknown>; done: () => void; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function confirm() {
    setBusy(true); setError("");
    try { await action(); toast.success("Changes saved"); done(); onClose(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <Modal open onClose={() => !busy && onClose()} title={title} footer={<><Button variant="secondary" disabled={busy} onClick={onClose}>Keep unchanged</Button><Button loading={busy} onClick={confirm}>Confirm</Button></>}>
    <p>{description}</p>{error && <div className="mt-4"><ErrorBanner message={error} /></div>}
  </Modal>;
}
export const tableClass = "w-full text-left text-sm [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-border [&_th]:px-3 [&_th]:py-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:text-muted [&_td]:border-b [&_td]:border-border/60 [&_td]:px-3 [&_td]:py-4";
