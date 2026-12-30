
"use client";

import { toast } from "sonner";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import { useAdminProfile } from "@/components/Shared/Workspace/AdminProfileContext";
import { Heading, Panel } from "@/components/Shared/Workspace/Shared";
import { Input } from "@/components/Shared/UI/Field";
import { adminAccount } from "@/features/auth/admin-auth";

export default function AdminProfilePage() {
  const { profile, setProfile } = useAdminProfile();
  return (
    <div className="max-w-2xl">
      <Heading title="Profile" description="Manage the name displayed on your administrator account." />
      <Panel>
        <AdminForm submitLabel="Save profile" onSubmit={async data => {
          const updated = await adminAccount.updateProfile(formText(data, "name"));
          setProfile(updated);
          toast.success("Profile updated");
        }}>
          <Input label="Display name" name="name" defaultValue={profile.name} maxLength={120} required />
          <Input label="Account email" value={profile.email} readOnly />
          <p className="text-sm text-muted">Role: {profile.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}</p>
        </AdminForm>
      </Panel>
    </div>
  );
}
