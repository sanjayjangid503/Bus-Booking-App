import { createStorageStore } from "@/app/state/storage-store";
import type { User } from "@/shared/utils/types";

export interface Session {
  token: string;
  user: User;
}

export const sessionStore = createStorageStore<Session>("local", "busgo.session");
