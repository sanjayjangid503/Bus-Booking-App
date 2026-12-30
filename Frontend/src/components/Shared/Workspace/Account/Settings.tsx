
"use client";

import { toast } from "sonner";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import { AdminInvitation } from "@/components/Shared/Workspace/Account/AdminInvitation";
import { useAdminProfile } from "@/components/Shared/Workspace/AdminProfileContext";
import { AdminSessions } from "@/components/Shared/Workspace/Account/AdminSessions";
import { Heading, Panel } from "@/components/Shared/Workspace/Shared";
import { PasswordInput } from "@/components/Shared/Auth/PasswordInput";
import { adminAccount } from "@/features/auth/admin-auth";

export default function AdminSettings() {
  const { profile } = useAdminProfile();
  return (
    <div className="max-w-3xl space-y-6">
      <Heading title="Settings" description="Manage your password and administrator sessions." />
      <Panel>
        <h2 className="mb-2 font-bold">Change password</h2>
        <p className="mb-4 text-sm text-muted">Changing it signs out every admin session for this account.</p>
        <AdminForm submitLabel="Change password" onSubmit={async data => {
          const password = formText(data, "password");
          if (password !== formText(data, "confirmation")) throw new Error("New passwords do not match.");
          await adminAccount.changePassword(formText(data, "current"), password);
          toast.success("Password changed. Sign in again.");
        }}>
          <PasswordInput label="Current password" name="current" autoComplete="current-password" required />
          <PasswordInput label="New password" name="password" autoComplete="new-password" minLength={12} required />
          <PasswordInput label="Confirm new password" name="confirmation" autoComplete="new-password" minLength={12} required />
        </AdminForm>
      </Panel>
      <AdminSessions />
      {profile.role === "SUPER_ADMIN" && <AdminInvitation />}
    </div>
  );
}
