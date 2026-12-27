export interface IUser {
    role?: "USER" | "ADMIN";
    isBlocked?: boolean;
    name: string;
    email: string;
    password: string
}

export interface ILoginInput {
    email: string;
    password: string
}
