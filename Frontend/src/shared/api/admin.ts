import { adminRequest } from "@/features/auth/admin-auth";
import type { Booking, Bus, Pagination, Route, User } from "@/shared/utils/types";
export type AdminBus = Bus & { isActive: boolean; amenities: string[]; fare: number; departureTime: string; operatingDays: number[]; unavailableDates: string[] };
export type AdminRoute = Route & { isActive: boolean; boardingPoints: string[]; droppingPoints: string[] };
export type AdminUser = User & { role: NonNullable<User["role"]>; isBlocked: boolean; createdAt: string };
export type AdminBooking = Omit<Booking, "user"> & { user: AdminUser | null };
export type Listing<T> = { items: T[]; pagination: Pagination };
export interface Dashboard {
  bookings: number; users: number; buses: number; bookingValue: number; collectedRevenue: null;
  revenueDefinition: string; recent: AdminBooking[]; trends: { date: string; count: number }[];
}
export const adminGet = <T,>(path: string, query?: Record<string, string | number | undefined>) =>
  adminRequest<T>(path, { query });
export const adminSave = <T,>(path: string, body: unknown, creating = false) =>
  adminRequest<T>(path, { method: creating ? "POST" : "PATCH", body });
export function arrivalTime(departure: string, duration: number) {
  const [h, m] = departure.split(":").map(Number);
  const total = h * 60 + m + duration;
  return String(Math.floor(total / 60) % 24).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0") +
    (total >= 1440 ? " (+" + Math.floor(total / 1440) + " day)" : "");
}
