"use client";
import {useRouter} from "next/navigation";
import {AdminAuthCard} from "@/components/Shared/Workspace/Auth/AdminAuthCard";
import {AdminForm,formText} from "@/components/Shared/Workspace/Auth/AdminForm";
import {Input} from "@/components/Shared/UI/Field";
import {PasswordInput} from "@/components/Shared/Auth/PasswordInput";
import { adminAccount } from "@/features/auth/admin-auth";
export default function Login(){
  const router=useRouter();
  return <AdminAuthCard title="Super Admin sign in" description="Use your Super Admin credentials.">
    <AdminForm submitLabel="Sign in" onSubmit={async data=>{
      await adminAccount.login(formText(data, "email"), formText(data, "password"), "super-admin");
      router.replace("/super-admin/dashboard");
    }}><Input label="Email" name="email" type="email" autoComplete="username" required/>
      <PasswordInput label="Password" name="password" autoComplete="current-password" required/></AdminForm>
  </AdminAuthCard>;
}
