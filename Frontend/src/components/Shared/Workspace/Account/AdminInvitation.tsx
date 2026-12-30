
"use client";

import { useState } from "react";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import { Panel } from "@/components/Shared/Workspace/Shared";
import { Input } from "@/components/Shared/UI/Field";
import { adminAccount, type Invitation } from "@/features/auth/admin-auth";

export function AdminInvitation() {
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  return (
    <Panel>
      <h2 className="mb-2 font-bold">Invite an administrator</h2>
      <p className="mb-4 text-sm text-muted">Create a one-time code tied to the recipient’s email. Share the code privately and direct them to /admin/register.</p>
      <AdminForm submitLabel="Create invitation" onSubmit={async data => {
        setInvitation(null);
        setInvitation(await adminAccount.invite(formText(data, "email")));
      }}>
        <Input label="Recipient email" name="email" type="email" maxLength={254} required />
      </AdminForm>
      {invitation && (
        <div className="mt-5 space-y-2 rounded-xl bg-surface-2 p-4">
          <p role="status" className="text-sm font-semibold">Invitation created for {invitation.email}</p>
          <Input label="Invitation code" value={invitation.token} readOnly onFocus={event => event.currentTarget.select()} />
          <p className="text-sm text-muted">Expires {new Date(invitation.expiresAt).toLocaleString()}.</p>
        </div>
      )}
    </Panel>
  );
}
