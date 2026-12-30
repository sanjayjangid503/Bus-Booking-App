
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminAccount } from "@/features/auth/admin-auth";
import { AdminAuthCard } from "@/components/Shared/Workspace/Auth/AdminAuthCard";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import { PasswordInput } from "@/components/Shared/Auth/PasswordInput";
import { Input } from "@/components/Shared/UI/Field";

export default function AdminLogin() {
  const router = useRouter();
  return (
    <AdminAuthCard title="Admin sign in" description="Use your administrator email and password.">
      <AdminForm submitLabel="Sign in" onSubmit={async data => {
        await adminAccount.login(formText(data, "email"), formText(data, "password"));
        router.replace("/admin/dashboard");
      }}>
        <Input label="Email" name="email" type="email" autoComplete="username" maxLength={254} required />
        <PasswordInput label="Password" name="password" autoComplete="current-password" required />
      </AdminForm>
      <p className="mt-5 text-sm text-muted">
        Have an invitation? <Link href="/admin/register" className="font-semibold text-brand">Create an account</Link>
      </p>
    </AdminAuthCard>
  );
}
