import { staffRequest } from "@/features/auth/admin-auth";

export function governance<T>(path: string, method: "GET" | "POST" | "PATCH" = "GET", body?: unknown) {
  return staffRequest<T>("/super-admin" + path, { method, body });
}
