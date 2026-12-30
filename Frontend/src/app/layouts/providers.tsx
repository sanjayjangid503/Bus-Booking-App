"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { store,serverSnapshot } from "@/app/state/store";
import { Toaster } from "sonner";
import { AuthProvider } from "@/features/auth/AuthContext";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store} serverState={serverSnapshot}><AuthProvider>
      {children}
      <Toaster position="top-center" richColors closeButton theme="system" />
    </AuthProvider></Provider>
  );
}
