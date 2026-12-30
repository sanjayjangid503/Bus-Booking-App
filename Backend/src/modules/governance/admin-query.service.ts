import User from "../users/User.model.js";
import Bus from "../fleet/Bus.model.js";
import Route from "../bus-routes/Route.model.js";
import Booking from "../bookings/Booking.model.js";
import type { IUser } from "../auth/auth.types.js";
import type { QueryFilter } from "mongoose";
import { ensure, escapeRegex } from "./admin-validation.js";
import { pagination } from "./admin-request.validator.js";

type Page = { page: number; limit: number; skip: number };

export async function listBuses({ page, limit, skip }: Page, { q, active }: { q: string | undefined; active: string | undefined }) {
    const filter = {
        ...(q ? { $or: [{ operator: new RegExp(escapeRegex(q), "i") }, { busNumber: new RegExp(escapeRegex(q), "i") }] } : {}),
        ...(active ? { isActive: active === "true" ? { $ne: false } : false } : {})
    };
    const [items, total] = await Promise.all([Bus.find(filter).populate("route").sort({ createdAt: -1 }).skip(skip).limit(limit), Bus.countDocuments(filter)]);
    return { items, pagination: pagination(total, page, limit) };
}

export async function listRoutes({ page, limit, skip }: Page, q: string | undefined) {
    const filter = q ? { $or: [{ from: new RegExp(escapeRegex(q), "i") }, { to: new RegExp(escapeRegex(q), "i") }] } : {};
    const [items, total] = await Promise.all([Route.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit), Route.countDocuments(filter)]);
    return { items, pagination: pagination(total, page, limit) };
}

export async function listBookings({ page, limit, skip }: Page, { q, status, bus, user, from, to }: Record<"q" | "status" | "bus" | "user" | "from" | "to", string | undefined>) {
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (bus) filter.bus = bus;
    if (user) filter.user = user;
    if (from || to) filter.travelDate = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) };
    if (q) {
        const regex = new RegExp(escapeRegex(q), "i");
        const customers = await User.find({ $or: [{ name: regex }, { email: regex }] }).select("_id");
        const buses = await Bus.find({ $or: [{ operator: regex }, { busNumber: regex }] }).select("_id");
        filter.$or = [{ bookingNumber: regex }, { user: { $in: customers.map(u => u._id) } }, { bus: { $in: buses.map(b => b._id) } }];
    }
    const [items, total] = await Promise.all([
        Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
            .populate("user", "name email isBlocked").populate({ path: "bus", populate: { path: "route" } }),
        Booking.countDocuments(filter)
    ]);
    return { items, pagination: pagination(total, page, limit) };
}

export async function listUsers({ page, limit, skip }: Page, { q, blocked, role }: { q: string | undefined; blocked: string | undefined; role: IUser["role"] }) {
    const filter: QueryFilter<IUser> = {
        ...(role ? { role: role === "USER" ? { $nin: ["ADMIN", "SUPER_ADMIN"] as const } : role } : {}),
        ...(q ? { $or: [{ name: new RegExp(escapeRegex(q), "i") }, { email: new RegExp(escapeRegex(q), "i") }] } : {}),
        ...(blocked ? { isBlocked: blocked === "true" ? true : { $ne: true } } : {})
    };
    const [items, total] = await Promise.all([
        User.find(filter).select("name email role isBlocked accountStatus createdAt").sort({ createdAt: -1 }).skip(skip).limit(limit),
        User.countDocuments(filter)
    ]);
    return { items, pagination: pagination(total, page, limit) };
}

export async function getBooking(id: string) {
    const booking = await Booking.findById(id).populate("user", "name email").populate({ path: "bus", populate: { path: "route" } });
    ensure(booking, "Booking not found", 404);
    return booking;
}
