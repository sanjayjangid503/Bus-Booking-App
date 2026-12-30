import type { Request, Response } from "express";
import * as queries from "./admin-query.service.js";
import { ensure, objectId, date } from "./admin-validation.js";
import { saveBus, saveRoute, changeBookingStatus, blockUser, dashboard } from "./admin.service.js";
import { jsonBody, queryString, pageInfo } from "./admin-request.validator.js";

export async function getDashboard(_req: Request, res: Response) { res.json(await dashboard()); }

export async function listBuses(req: Request, res: Response) {
    const page = pageInfo(req);
    const q = queryString(req, "q"), active = queryString(req, "active");
    if (active) ensure(["true","false"].includes(active), "Invalid active filter");
    res.json(await queries.listBuses(page, { q, active }));
}

export async function createBus(req: Request, res: Response) { res.status(201).json(await saveBus(undefined, jsonBody(req))); }

export async function updateBus(req: Request, res: Response) { res.json(await saveBus(objectId(req.params.id), jsonBody(req))); }

export async function listRoutes(req: Request, res: Response) {
    const page = pageInfo(req);
    const q = queryString(req, "q");
    res.json(await queries.listRoutes(page, q));
}

export async function createRoute(req: Request, res: Response) { res.status(201).json(await saveRoute(undefined, jsonBody(req))); }

export async function updateRoute(req: Request, res: Response) { res.json(await saveRoute(objectId(req.params.id), jsonBody(req))); }

export async function listBookings(req: Request, res: Response) {
    const page = pageInfo(req);
    const q = queryString(req, "q"), status = queryString(req, "status"), bus = queryString(req, "bus"), user = queryString(req, "user");
    const from = queryString(req, "from"), to = queryString(req, "to");
    if (status) ensure(["PENDING","CONFIRMED","CANCELLED","COMPLETED"].includes(status), "Invalid status");
    if (from) date(from);
    if (to) date(to);
    if (from && to) ensure(from <= to, "End date must follow start date");
    res.json(await queries.listBookings(page, { q, status, bus: bus ? objectId(bus) : undefined, user: user ? objectId(user) : undefined, from, to }));
}

export async function getBooking(req: Request, res: Response) {
    res.json(await queries.getBooking(objectId(req.params.id)));
}

export async function updateBooking(req: Request, res: Response) {
    res.json(await changeBookingStatus(objectId(req.params.id), jsonBody(req).status));
}

export async function listUsers(req: Request, res: Response) {
    const page = pageInfo(req);
    const q = queryString(req, "q"), blocked = queryString(req, "blocked");
    const role = queryString(req, "role");
    ensure(role === undefined || role === "USER" || role === "ADMIN" || role === "SUPER_ADMIN", "Invalid role filter");
    if (blocked) ensure(["true","false"].includes(blocked), "Invalid blocked filter");
    res.json(await queries.listUsers(page, { q, blocked, role }));
}

export async function updateUser(req: Request, res: Response) {
    res.json(await blockUser(objectId(req.params.id), jsonBody(req).isBlocked, req.userId));
}
