import mongoose, { type ClientSession } from "mongoose";
import Bus from "../fleet/Bus.model.js";
import Route from "../bus-routes/Route.model.js";
import Booking from "../bookings/Booking.model.js";
import User from "../users/User.model.js";
import SeatReservation from "../seat-inventory/seatReservation.model.js";
import { bool, busInput, routeInput, ensure, objectId } from "./admin-validation.js";
import { departureAt } from "../seat-inventory/inventory.service.js";

async function hasCommitments(busIds: mongoose.Types.ObjectId[], session: ClientSession) {
    const booking = await Booking.exists({ bus: { $in: busIds } }).session(session);
    const lock = await SeatReservation.exists({
        bus: { $in: busIds }, status: "LOCKED", lockExpiresAt: { $gt: new Date() }
    }).session(session);
    return !!(booking || lock);
}
export async function saveBus(id: string | undefined, body: Record<string, unknown>) {
    const input = busInput(body);
    const session = await mongoose.startSession();
    try {
        return await session.withTransaction(async () => {
            const existing = id ? await Bus.findOneAndUpdate(
                { _id: objectId(id) }, { $inc: { inventoryVersion: 1 } }, { returnDocument: "after", session }
            ) : null;
            if (id) ensure(existing, "Bus not found", 404);
            const route = await Route.findOneAndUpdate(
                { _id: input.route }, { $inc: { inventoryVersion: 1 } }, { session, returnDocument: "after" }
            );
            ensure(route, "Route not found", 404);
            ensure(!input.isActive || route.isActive !== false, "Activate the route before activating this bus");
            if (existing) {
                const structuralChanged = existing.operator !== input.operator || existing.busNumber !== input.busNumber ||
                    existing.busType !== input.busType || existing.totalSeats !== input.totalSeats ||
                    JSON.stringify(existing.seatLayout) !== JSON.stringify(input.seatLayout) ||
                    existing.route.toString() !== input.route || existing.departureTime !== input.departureTime;
                if (structuralChanged) ensure(
                    !(await hasCommitments([existing._id as mongoose.Types.ObjectId], session)),
                    "Bus identity, route, departure and layout are protected by booking history or active holds. Create a new bus service instead.", 409
                );
                if (existing.fare !== input.fare) {
                    ensure(!(await SeatReservation.exists({ bus: existing._id, status: "LOCKED", lockExpiresAt: { $gt: new Date() } }).session(session)),
                        "Wait for active seat holds to expire before changing the fare", 409);
                }
                existing.set(input);
                await existing.save({ session });
                return existing;
            }
            return (await Bus.create([input], { session }))[0];
        });
    } finally { await session.endSession(); }
}
export async function saveRoute(id: string | undefined, body: Record<string, unknown>) {
    const input = routeInput(body);
    const session = await mongoose.startSession();
    try {
        return await session.withTransaction(async () => {
            if (!id) return (await Route.create([input], { session }))[0];
            const existing = await Route.findOneAndUpdate(
                { _id: objectId(id) }, { $inc: { inventoryVersion: 1 } }, { returnDocument: "after", session }
            );
            ensure(existing, "Route not found", 404);
            const changed = existing.from !== input.from || existing.to !== input.to || existing.duration !== input.duration ||
                JSON.stringify(existing.stopes) !== JSON.stringify(input.stopes) ||
                JSON.stringify(existing.boardingPoints) !== JSON.stringify(input.boardingPoints) ||
                JSON.stringify(existing.droppingPoints) !== JSON.stringify(input.droppingPoints);
            if (changed) {
                const buses = await Bus.find({ route: existing._id }).select("_id").session(session);
                ensure(!(await hasCommitments(buses.map(bus => bus._id as mongoose.Types.ObjectId), session)),
                    "Route details are protected by booking history or active holds. Create a new route instead.", 409);
            }
            existing.set(input);
            await existing.save({ session });
            return existing;
        });
    } finally { await session.endSession(); }
}
export async function changeBookingStatus(id: string, status: unknown) {
    ensure(typeof status === "string" && ["CONFIRMED", "CANCELLED", "COMPLETED"].includes(status), "Invalid target status");
    const session = await mongoose.startSession();
    try {
        return await session.withTransaction(async () => {
            const booking = await Booking.findById(objectId(id)).session(session);
            ensure(booking, "Booking not found", 404);
            const transitions: Record<string, string[]> = { PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["COMPLETED", "CANCELLED"], CANCELLED: [], COMPLETED: [] };
            ensure(transitions[booking.status]?.includes(String(status)), "This status transition is not allowed", 409);
            const bus = await Bus.findById(booking.bus).session(session);
            const route = bus ? await Route.findById(bus.route).session(session) : null;
            if (status === "COMPLETED") {
                ensure(bus && route, "Trip details are missing", 409);
                const arrival = departureAt(booking.travelDate.toISOString().slice(0,10), bus.departureTime ?? "08:00").getTime() + route.duration * 60000;
                ensure(arrival <= Date.now(), "A trip can only be completed after its scheduled arrival", 409);
            }
            if (status === "CONFIRMED") {
                const count = await SeatReservation.countDocuments({
                    bus: booking.bus, travelDate: booking.travelDate, seatNumber: { $in: booking.seats },
                    user: booking.user, status: "BOOKED"
                }).session(session);
                ensure(count === booking.seats.length, "Reservation is missing; cancel this booking and create a new one", 409);
            }
            if (status === "CANCELLED") {
                await SeatReservation.updateMany({
                    bus: booking.bus, travelDate: booking.travelDate, seatNumber: { $in: booking.seats },
                    user: booking.user, status: "BOOKED"
                }, { $set: { status: "AVAILABLE" }, $unset: { user: "", lockedAt: "", lockExpiresAt: "" } }, { session });
            }
            booking.status = status as "CONFIRMED" | "CANCELLED" | "COMPLETED";
            await booking.save({ session });
            return booking;
        });
    } finally { await session.endSession(); }
}
export async function blockUser(id: string, value: unknown, actor: string) {
    const blocked = bool(value);
    ensure(objectId(id) !== actor, "You cannot block your own account", 409);
    const user = await User.findOneAndUpdate(
        { _id: id, role: { $nin: ["ADMIN", "SUPER_ADMIN"] } }, { $set: { isBlocked: blocked } },
        { returnDocument: "after", runValidators: true }
    ).select("name email role isBlocked createdAt");
    ensure(user, "User not found or protected administrator account", 409);
    return user;
}
export async function dashboard() {
    const start = new Date();
    start.setUTCHours(0,0,0,0);
    start.setUTCDate(start.getUTCDate() - 29);
    const [bookings, users, buses, value, recent, groups] = await Promise.all([
        Booking.countDocuments(), User.countDocuments(), Bus.countDocuments(),
        Booking.aggregate([{ $match: { status: { $in: ["CONFIRMED", "COMPLETED"] } } }, { $group: { _id: null, amount: { $sum: "$totalAmount" } } }]),
        Booking.find().sort({ createdAt: -1 }).limit(5).populate("user", "name email").populate({ path: "bus", populate: { path: "route" } }),
        Booking.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } }, count: { $sum: 1 }
        } }, { $sort: { _id: 1 } }])
    ]);
    const counts = new Map(groups.map(g => [g._id, g.count]));
    const trends = Array.from({ length: 30 }, (_, i) => {
        const day = new Date(start.getTime() + i * 86400000).toISOString().slice(0,10);
        return { date: day, count: counts.get(day) ?? 0 };
    });
    return { bookings, users, buses, bookingValue: value[0]?.amount ?? 0, collectedRevenue: null,
        revenueDefinition: "Booking value is the total of CONFIRMED and COMPLETED bookings. Collected revenue is unavailable because payments are not tracked.",
        recent, trends };
}
