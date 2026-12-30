import mongoose from "mongoose";
import type { BusType } from "../fleet/bus.types.js";
export class AdminError extends Error {
    constructor(public status: number, message: string) { super(message); }
}
export function ensure(condition: unknown, message: string, status = 400): asserts condition {
    if (!condition) throw new AdminError(status, message);
}
export function objectId(value: unknown) {
    ensure(typeof value === "string" && mongoose.isObjectIdOrHexString(value), "Invalid ID");
    return value;
}
export function text(value: unknown, label: string, max = 120): string {
    ensure(typeof value === "string" && value.trim().length > 0 && value.trim().length <= max, label + " is required (maximum " + max + " characters)");
    return value.trim();
}
export function number(value: unknown, label: string, min: number, max: number, integer = false) {
    ensure(typeof value === "number" && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value)), label + " must be " + (integer ? "an integer" : "a number") + " between " + min + " and " + max);
    return value;
}
export function bool(value: unknown) {
    ensure(typeof value === "boolean", "Expected true or false");
    return value;
}
export function date(value: unknown) {
    ensure(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value, "Use a valid YYYY-MM-DD date");
    return value;
}
function time(value: unknown) {
    ensure(typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value), "Time must use HH:mm (24-hour IST)");
    return value;
}
function strings(value: unknown, label: string, max = 40) {
    ensure(Array.isArray(value) && value.length <= max, label + " must contain at most " + max + " entries");
    return [...new Set(value.map(v => text(v, label)))];
}
export function busInput(value: Record<string, unknown>) {
    const busType = text(value.busType, "Bus type");
    ensure(["AC_SEATER","NON_AC_SEATER","AC_SLEEPER","NON_AC_SLEEPER"].includes(busType), "Invalid bus type");
    const totalSeats = number(value.totalSeats, "Capacity", 1, 100, true);
    ensure(Array.isArray(value.seatLayout) && value.seatLayout.length > 0 && value.seatLayout.length <= 100, "Provide seat rows");
    const seatLayout: string[][] = value.seatLayout.map(row => {
        ensure(Array.isArray(row) && row.length > 0 && row.length <= 10, "Each seat row must have 1-10 positions");
        return row.map(seat => {
            ensure(typeof seat === "string" && (seat === "" || /^[A-Za-z0-9-]{1,8}$/.test(seat)), "Seat labels must use 1-8 letters, numbers or hyphens; empty strings represent aisles");
            return seat;
        });
    });
    const seats = seatLayout.flat().filter(Boolean);
    ensure(seats.length === totalSeats && new Set(seats).size === totalSeats, "Capacity must equal the number of unique non-empty seats");
    ensure(Array.isArray(value.operatingDays) && value.operatingDays.length > 0, "Select operating days");
    const operatingDays = [...new Set(value.operatingDays.map(day => number(day, "Weekday", 0, 6, true)))];
    ensure(Array.isArray(value.unavailableDates) && value.unavailableDates.length <= 366, "Provide at most 366 unavailable dates");
    return {
        operator: text(value.operator, "Operator"), busNumber: text(value.busNumber, "Registration", 30), busType: busType as BusType,
        totalSeats, seatLayout, route: objectId(value.route), fare: number(value.fare, "Fare", 0, 100000),
        departureTime: time(value.departureTime), operatingDays,
        unavailableDates: [...new Set(value.unavailableDates.map(date))],
        amenities: strings(value.amenities, "Amenities"), isActive: bool(value.isActive)
    };
}
export function routeInput(value: Record<string, unknown>) {
    const from = text(value.from, "Origin"), to = text(value.to, "Destination");
    ensure(from.toLowerCase() !== to.toLowerCase(), "Origin and destination must differ");
    ensure(Array.isArray(value.stopes) && value.stopes.length <= 50, "Provide at most 50 stops");
    const stopes = value.stopes.map(stop => {
        ensure(stop && typeof stop === "object", "Invalid stop");
        return { city: text(stop.city, "Stop city"), arrival: time(stop.arrival), departure: time(stop.departure) };
    });
    return { from, to, duration: number(value.duration, "Duration in minutes", 1, 4320, true), stopes,
        boardingPoints: strings(value.boardingPoints, "Boarding points"), droppingPoints: strings(value.droppingPoints, "Dropping points"), isActive: bool(value.isActive) };
}
export const escapeRegex = (value: string) => value.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
