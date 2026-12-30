
import { ensure, text } from "../governance/admin-validation.js";

export function adminEmail(value: unknown) {
    const email = text(value, "Email", 254).toLowerCase();
    ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid email address");
    return email;
}

export function adminPassword(value: unknown, minLength = 1) {
    ensure(typeof value === "string" && value.length >= minLength && Buffer.byteLength(value) <= 72,
        minLength > 1 ? "Use at least 12 characters and at most 72 UTF-8 bytes" : "Enter a valid password");
    return value;
}

export function isAdminToken(value: unknown): value is string {
    return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}
