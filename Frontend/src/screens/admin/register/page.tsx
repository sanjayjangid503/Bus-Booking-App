"use client";

import Link from "next/link";
import { useState } from "react";
import { adminAccount } from "@/features/auth/admin-auth";
import { AdminAuthCard } from "@/components/Shared/Workspace/Auth/AdminAuthCard";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import { PasswordInput } from "@/components/Shared/Auth/PasswordInput";
import { ButtonLink } from "@/components/Shared/UI/Button";
import { Input } from "@/components/Shared/UI/Field";

export default function AdminRegister() {
  const [registered, setRegistered] = useState(false);
  return (
    <AdminAuthCard title="Create an admin account" description="Enter the email and invitation code provided by a Super Admin.">
      {registered ? (
        <div className="space-y-4">
          <p role="status" className="font-semibold text-success">Account created. You can now sign in.</p>
          <ButtonLink href="/admin/login">Go to admin sign in</ButtonLink>
        </div>
      ) : (
        <>
          <AdminForm submitLabel="Create admin account" onSubmit={async data => {
            await adminAccount.register({
              name: formText(data, "name"), email: formText(data, "email"),
              password: formText(data, "password"), invitation: formText(data, "invitation").trim(),
            });
            setRegistered(true);
          }}>
            <Input label="Name" name="name" autoComplete="name" maxLength={120} required />
            <Input label="Email" name="email" type="email" autoComplete="username" maxLength={254} required />
            <Input label="Invitation code" name="invitation" autoComplete="off" spellCheck={false} required />
            <PasswordInput label="Password" name="password" autoComplete="new-password" minLength={12}
              hint="Use 12 or more characters, up to 72 UTF-8 bytes." required />
          </AdminForm>
          <Link href="/admin/request" className="mt-5 block text-sm font-semibold text-brand">Request an invitation</Link>
          <Link href="/admin/login" className="mt-5 inline-block text-sm font-semibold text-brand">Return to sign in</Link>
        </>
      )}
    </AdminAuthCard>
  );
}
