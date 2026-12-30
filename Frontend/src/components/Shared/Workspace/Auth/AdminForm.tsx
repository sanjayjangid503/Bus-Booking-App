
"use client";

import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/Shared/UI/Button";
import { ErrorBanner } from "@/components/Shared/UI/Feedback";
import { useAdminAction } from "@/shared/utils/use-admin-action";

export function AdminForm({ children, submitLabel, onSubmit }: {
  children: ReactNode;
  submitLabel: string;
  onSubmit: (data: FormData) => Promise<unknown>;
}) {
  const action = useAdminAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void action.run(() => onSubmit(data));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {action.error && <div role="alert"><ErrorBanner message={action.error} /></div>}
      <fieldset disabled={action.busy} className="space-y-4">{children}</fieldset>
      <Button type="submit" loading={action.busy}>{submitLabel}</Button>
    </form>
  );
}

export function formText(data: FormData, name: string) {
  return String(data.get(name) ?? "");
}
