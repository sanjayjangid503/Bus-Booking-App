
import type { Request } from "express";
import { ensure } from "./admin-validation.js";

export function jsonBody(req: Request): Record<string, unknown> {
    ensure(req.body && typeof req.body === "object" && !Array.isArray(req.body), "A JSON object is required");
    return req.body;
}

export function queryString(req: Request, key: string) {
    const value = req.query[key];
    if (value === undefined || value === "") return undefined;
    ensure(typeof value === "string" && value.length <= 120, "Invalid " + key);
    return value;
}

export function pageInfo(req: Request) {
    const page = Number(queryString(req, "page") ?? 1);
    const limit = Number(queryString(req, "limit") ?? 10);
    ensure(Number.isInteger(page) && page >= 1 && page <= 100000, "Invalid page");
    ensure(Number.isInteger(limit) && limit >= 1 && limit <= 100, "Limit must be between 1 and 100");
    return { page, limit, skip: (page - 1) * limit };
}

export function pagination(total: number, page: number, limit: number) {
    return { total, page, limit, totalPages: Math.ceil(total / limit) };
}
