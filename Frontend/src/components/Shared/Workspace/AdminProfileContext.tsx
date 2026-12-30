
"use client";

import { createContext, useContext } from "react";
import type { AdminProfile } from "@/features/auth/admin-auth";

export const AdminProfileContext = createContext<{
  profile: AdminProfile;
  setProfile: (profile: AdminProfile) => void;
} | null>(null);

export function useAdminProfile() {
  const value = useContext(AdminProfileContext);
  if (!value) throw new Error("Admin profile requires the protected layout");
  return value;
}
