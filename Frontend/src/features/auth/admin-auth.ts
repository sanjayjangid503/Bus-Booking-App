
import { request, ApiError } from "@/shared/api/api";
import { createStorageStore } from "@/app/state/storage-store";
import type { User } from "@/shared/utils/types";

export type AdminProfile = Pick<User, "_id" | "name" | "email"> & { role: "ADMIN" | "SUPER_ADMIN" };
export type AdminSession = { user: AdminProfile; expiresAt: string };
export type SessionRecord = { id: string; current: boolean; expiresAt: string; createdAt: string };
export type Invitation = { email: string; token: string; expiresAt: string };

export const adminToken = createStorageStore<string>("session", "busgo.admin.token");

export async function staffRequest<T>(path: string, options: Parameters<typeof request>[1] = {}) {
  const token = adminToken.get();
  try {
    return await request<T>(path, { ...options, bearer: token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && adminToken.get() === token) adminToken.set(null);
    throw error;
  }
}

export function adminRequest<T>(path: string, options?: Parameters<typeof request>[1]) {
  return staffRequest<T>("/admin" + path, options);
}

export const adminAccount = {
  async login(email: string, password: string, scope: "admin" | "super-admin" = "admin") {
    const endpoint = scope === "admin" ? "/admin/auth/login" : "/super-admin/login";
    const result = await request<AdminSession & { token: string }>(endpoint, {
      method: "POST", body: { email, password },
    });
    adminToken.set(result.token);
  },
  register: (body: { name: string; email: string; password: string; invitation: string }) =>
    request("/admin/auth/register", { method: "POST", body }),
  requestInvitation: (body: { name: string; email: string }) =>
    request("/super-admin/requests", { method: "POST", body }),
  session: () => adminRequest<AdminSession>("/auth/session"),
  async logout() {
    try { await adminRequest("/auth/logout", { method: "POST" }); }
    catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
    adminToken.set(null);
  },
  updateProfile: (name: string) => adminRequest<AdminProfile>("/profile", { method: "PATCH", body: { name } }),
  async changePassword(currentPassword: string, password: string) {
    await adminRequest("/settings/password", { method: "PATCH", body: { currentPassword, password } });
    adminToken.set(null);
  },
  sessions: () => adminRequest<SessionRecord[]>("/settings/sessions"),
  revokeSession: (id: string) => adminRequest("/settings/sessions/" + id, { method: "DELETE" }),
  invite: (email: string) => adminRequest<Invitation>("/settings/invitations", { method: "POST", body: { email } }),
};
