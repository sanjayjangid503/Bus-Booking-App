export type UserRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export function isAdminRole(role: UserRole | undefined): role is "ADMIN" | "SUPER_ADMIN" {
    return role === "ADMIN" || role === "SUPER_ADMIN";
}

export interface IUser {
    role?: UserRole;
    adminAuthVersion?: number;
    accountStatus?: string;
    isBlocked?: boolean;
    name: string;
    email: string;
    password: string
}

export interface ILoginInput {
    email: string;
    password: string
}
