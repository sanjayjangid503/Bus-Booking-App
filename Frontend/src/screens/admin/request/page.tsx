"use client";
import {useState} from "react";
import {AdminAuthCard} from "@/components/Shared/Workspace/Auth/AdminAuthCard";
import { AdminForm, formText } from "@/components/Shared/Workspace/Auth/AdminForm";
import {Input} from "@/components/Shared/UI/Field";
import { adminAccount } from "@/features/auth/admin-auth";
export default function Apply(){
  const [sent,setSent]=useState(false);
  return <AdminAuthCard title="Request admin access" description="A Super Admin will review your application.">
    {sent?<p role="status">Application received.</p>:<AdminForm submitLabel="Request access" onSubmit={async data=>{
      await adminAccount.requestInvitation({ name: formText(data, "name"), email: formText(data, "email") });
      setSent(true);
    }}><Input name="name" label="Name" required/><Input name="email" label="Email" type="email" required/></AdminForm>}
  </AdminAuthCard>;
}
