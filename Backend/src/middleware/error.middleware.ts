
import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { AdminError } from "../modules/governance/admin-validation.js";

export const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof AdminError) return res.status(error.status).json({ message: error.message });
    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
        return res.status(400).json({ message: "Invalid input. Check all fields." });
    }
    if (error && typeof error === "object") {
        if ("code" in error && error.code === 11000) {
            return res.status(409).json({ message: "A record with these unique details already exists" });
        }
        if ("type" in error && error.type === "entity.parse.failed") {
            return res.status(400).json({ message: "Invalid JSON request" });
        }
        if ("type" in error && error.type === "entity.too.large") {
            return res.status(413).json({ message: "Request body is too large" });
        }
    }
    // Request parser errors and database errors can contain credentials or submitted values.
    console.error("Unhandled API error", error instanceof Error ? error.name : "UnknownError");
    return res.status(500).json({ message: "Unable to complete this action. Please try again." });
};
