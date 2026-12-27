import express, { type Request, type Response, type NextFunction } from "express";
import mongoose from "mongoose";
import { protect, requireAdmin } from "../middleware/auth.middleware.js";
import User from "../models/User.model.js";
import Bus from "../models/Bus.model.js";
import Route from "../models/Route.model.js";
import Booking from "../models/Booking.model.js";
import { AdminError, ensure, objectId, date, escapeRegex } from "../utils/admin-validation.js";
import { saveBus, saveRoute, changeBookingStatus, blockUser, dashboard } from "../services/admin.service.js";

const router = express.Router();
router.use(protect, requireAdmin);
router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const allowed = ["q", "page", "limit", "active", "status", "bus", "user", "from", "to", "blocked"];
    ensure(Object.keys(req.query).every(key => allowed.includes(key)), "Unknown query parameter");
    next();
});

function queryString(req: Request, key: string) {
    const value = req.query[key];
    if (value === undefined || value === "") return undefined;
    ensure(typeof value === "string" && value.length <= 120, "Invalid " + key);
    return value;
}
function pageInfo(req: Request) {
    const page = Number(queryString(req, "page") ?? 1), limit = Number(queryString(req, "limit") ?? 10);
    ensure(Number.isInteger(page) && page >= 1 && page <= 100000, "Invalid page");
    ensure(Number.isInteger(limit) && limit >= 1 && limit <= 100, "Limit must be between 1 and 100");
    return { page, limit, skip: (page - 1) * limit };
}
function pagination(total: number, page: number, limit: number) {
    return { total, page, limit, totalPages: Math.ceil(total / limit) };
}
function body(req: Request): Record<string, unknown> {
    ensure(req.body && typeof req.body === "object" && !Array.isArray(req.body), "A JSON object is required");
    return req.body;
}
router.get("/dashboard", async (_req, res) => { res.json(await dashboard()); });
router.get("/buses", async (req, res) => {
    const { page, limit, skip } = pageInfo(req);
    const q = queryString(req, "q"), active = queryString(req, "active");
    if (active) ensure(["true","false"].includes(active), "Invalid active filter");
    const filter = {
        ...(q ? { $or: [{ operator: new RegExp(escapeRegex(q), "i") }, { busNumber: new RegExp(escapeRegex(q), "i") }] } : {}),
        ...(active ? { isActive: active === "true" ? { $ne: false } : false } : {})
    };
    const [items, total] = await Promise.all([Bus.find(filter).populate("route").sort({ createdAt: -1 }).skip(skip).limit(limit), Bus.countDocuments(filter)]);
    res.json({ items, pagination: pagination(total, page, limit) });
});
router.post("/buses", async (req, res) => { res.status(201).json(await saveBus(undefined, body(req))); });
router.patch("/buses/:id", async (req, res) => { res.json(await saveBus(objectId(req.params.id), body(req))); });
router.get("/routes", async (req, res) => {
    const { page, limit, skip } = pageInfo(req);
    const q = queryString(req, "q");
    const filter = q ? { $or: [{ from: new RegExp(escapeRegex(q), "i") }, { to: new RegExp(escapeRegex(q), "i") }] } : {};
    const [items, total] = await Promise.all([Route.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit), Route.countDocuments(filter)]);
    res.json({ items, pagination: pagination(total, page, limit) });
});
router.post("/routes", async (req, res) => { res.status(201).json(await saveRoute(undefined, body(req))); });
router.patch("/routes/:id", async (req, res) => { res.json(await saveRoute(objectId(req.params.id), body(req))); });
router.get("/bookings", async (req, res) => {
    const { page, limit, skip } = pageInfo(req);
    const q = queryString(req, "q"), status = queryString(req, "status"), bus = queryString(req, "bus"), user = queryString(req, "user");
    const from = queryString(req, "from"), to = queryString(req, "to");
    if (status) ensure(["PENDING","CONFIRMED","CANCELLED","COMPLETED"].includes(status), "Invalid status");
    if (from) date(from);
    if (to) date(to);
    if (from && to) ensure(from <= to, "End date must follow start date");
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (bus) filter.bus = objectId(bus);
    if (user) filter.user = objectId(user);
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
    res.json({ items, pagination: pagination(total, page, limit) });
});
router.get("/bookings/:id", async (req, res) => {
    const booking = await Booking.findById(objectId(req.params.id)).populate("user", "name email").populate({ path: "bus", populate: { path: "route" } });
    ensure(booking, "Booking not found", 404);
    res.json(booking);
});
router.patch("/bookings/:id/status", async (req, res) => {
    res.json(await changeBookingStatus(objectId(req.params.id), body(req).status));
});
router.get("/users", async (req, res) => {
    const { page, limit, skip } = pageInfo(req);
    const q = queryString(req, "q"), blocked = queryString(req, "blocked");
    if (blocked) ensure(["true","false"].includes(blocked), "Invalid blocked filter");
    const filter = {
        ...(q ? { $or: [{ name: new RegExp(escapeRegex(q), "i") }, { email: new RegExp(escapeRegex(q), "i") }] } : {}),
        ...(blocked ? { isBlocked: blocked === "true" ? true : { $ne: true } } : {})
    };
    const [items, total] = await Promise.all([
        User.find(filter).select("name email role isBlocked createdAt").sort({ createdAt: -1 }).skip(skip).limit(limit),
        User.countDocuments(filter)
    ]);
    res.json({ items, pagination: pagination(total, page, limit) });
});
router.patch("/users/:id", async (req, res) => {
    res.json(await blockUser(objectId(req.params.id), body(req).isBlocked, req.userId));
});
router.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof AdminError) return res.status(error.status).json({ message: error.message });
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError)
        return res.status(400).json({ message: "Invalid input. Check all fields." });
    if (error && typeof error === "object" && "code" in error && error.code === 11000)
        return res.status(409).json({ message: "A record with these unique details already exists" });
    console.error("Admin API failure", error);
    return res.status(500).json({ message: "Unable to complete this action. Please try again." });
});
export default router;
