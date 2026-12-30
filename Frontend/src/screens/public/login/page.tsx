import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/Client/Auth/AuthShell";
import { Skeleton } from "@/components/Shared/UI/Feedback";
import { LoginForm } from "@/components/Client/Auth/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Log in to book seats and manage your trips.">
      <Suspense fallback={<Skeleton className="h-72" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
