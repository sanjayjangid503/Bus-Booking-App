import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

process.env.JWT_SECRET = randomBytes(48).toString("hex");
const { default: app } = await import("../dist/app.js");
const { default: User } = await import("../dist/models/User.model.js");
const { default: Bus } = await import("../dist/models/Bus.model.js");
const { default: Route } = await import("../dist/models/Route.model.js");
const { default: Booking } = await import("../dist/models/Booking.model.js");
const { default: Reservation } = await import("../dist/models/seatReservation.model.js");
const { tokenGeneration } = await import("../dist/utils/jwt.js");
let replica, server, base, admin, user, adminToken, userToken, route, bus, booking;
const travelDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0,10);
const routeInput = { from: "Jaipur", to: "Delhi", duration: 300, stopes: [], boardingPoints: ["Central stand"], droppingPoints: ["Main terminal"], isActive: true };
const busInput = { operator: "Test operator", busNumber: "TEST-100", busType: "AC_SEATER", totalSeats: 4, seatLayout: [["1","2","","3","4"]], fare: 1250, departureTime: "09:00", operatingDays: [0,1,2,3,4,5,6], unavailableDates: [], amenities: ["Water"], isActive: true };
async function api(path, { token = adminToken, method = "GET", body } = {}) {
    const response = await fetch(base + path, {
        method, headers: { ...(token ? { Authorization: "Bearer " + token } : {}), "Content-Type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    return { status: response.status, data: await response.json() };
}
before(async () => {
    replica = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: "8.2.1" } });
    await mongoose.connect(replica.getUri());
    await Promise.all([User.init(), Bus.init(), Route.init(), Booking.init(), Reservation.init()]);
    admin = await User.create({ name: "Admin", email: "admin@example.test", password: randomBytes(20).toString("hex"), role: "ADMIN" });
    user = await User.create({ name: "Passenger", email: "passenger@example.test", password: randomBytes(20).toString("hex") });
    adminToken = tokenGeneration(String(admin._id));
    userToken = tokenGeneration(String(user._id));
    server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    base = "http://127.0.0.1:" + server.address().port + "/api";
});
after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    if (replica) await replica.stop();
});

test("admin and customer integration", async t => {
    await t.test("all admin endpoints reject anonymous and ordinary users", async () => {
        for (const [method,path] of [["GET","/dashboard"],["GET","/buses"],["POST","/buses"],["PATCH","/buses/" + new mongoose.Types.ObjectId()],["GET","/routes"],["POST","/routes"],["PATCH","/routes/" + new mongoose.Types.ObjectId()],["GET","/bookings"],["GET","/bookings/" + new mongoose.Types.ObjectId()],["PATCH","/bookings/" + new mongoose.Types.ObjectId() + "/status"],["GET","/users"],["PATCH","/users/" + user._id]]) {
            assert.equal((await api("/admin" + path, { method, token: "", body: method === "GET" ? undefined : {} })).status, 401);
            assert.equal((await api("/admin" + path, { method, token: userToken, body: method === "GET" ? undefined : {} })).status, 403);
        }
    });
    await t.test("public signup cannot assign an admin role or blocked state", async () => {
        const result = await api("/auth/register", { method: "POST", token: "", body: { name: "Signup", email: "signup@example.test", password: randomBytes(16).toString("hex"), role: "ADMIN", isBlocked: true } });
        assert.equal(result.status, 201);
        assert.equal(result.data.data.role, "USER");
        assert.equal(result.data.data.isBlocked, false);
        assert.equal((await api("/admin/dashboard", { token: result.data.token })).status, 403);
    });
    await t.test("roles are re-read for existing sessions", async () => {
        await User.updateOne({ _id: admin._id }, { role: "USER" });
        assert.equal((await api("/admin/dashboard")).status, 403);
        await User.updateOne({ _id: admin._id }, { role: "ADMIN" });
    });
    await t.test("creates a route and bus with server validation", async () => {
        let result = await api("/admin/routes", { method: "POST", body: routeInput });
        assert.equal(result.status, 201); route = result.data;
        result = await api("/admin/buses", { method: "POST", body: { ...busInput, route: route._id } });
        assert.equal(result.status, 201); bus = result.data;
        assert.equal(bus.fare, 1250);
        assert.equal((await api("/admin/buses", { method: "POST", body: { ...busInput, busNumber: "BAD", route: route._id, totalSeats: 5 } })).status, 400);
        assert.equal((await api("/admin/buses", { method: "POST", body: { ...busInput, route: route._id } })).status, 409);
    });
    await t.test("validates filters, dates, pagination and IDs", async () => {
        for (const path of ["/users?page=-1", "/buses?limit=1000", "/bookings?from=2026-02-30", "/bookings?status=UNKNOWN", "/users?q[x]=y", "/bookings/not-an-id"])
            assert.equal((await api("/admin" + path)).status, 400, path);
        assert.equal((await api("/admin/bookings/" + new mongoose.Types.ObjectId())).status, 404);
    });
    await t.test("customer search and seat prices reflect configured fares", async () => {
        const search = await api("/buses/search?from=Jaipur&to=Delhi&date=" + travelDate, { token: "" });
        assert.equal(search.data.result.buses[0].fare, 1250);
        const seats = await api("/buses/" + bus._id + "/seats?date=" + travelDate, { token: "" });
        assert.equal(seats.data.seats[0].price, 1250);
    });
    await t.test("unavailable dates exclude search and prevent booking bypass", async () => {
        assert.equal((await api("/admin/buses/" + bus._id, { method: "PATCH", body: { ...busInput, route: route._id, unavailableDates: [travelDate] } })).status, 200);
        assert.equal((await api("/buses/search?date=" + travelDate)).data.result.buses.length, 0);
        assert.notEqual((await api("/buses/" + bus._id + "/seats/lock", { token: userToken, method: "POST", body: { travelDate, seats: ["1"] } })).status, 200);
        await api("/admin/buses/" + bus._id, { method: "PATCH", body: { ...busInput, route: route._id } });
    });
    await t.test("active seat holds protect fare and layout changes", async () => {
        const hold = await api("/buses/" + bus._id + "/seats/lock", { token: userToken, method: "POST", body: { travelDate, seats: ["1"] } });
        assert.equal(hold.status, 200);
        assert.equal(hold.data.data.fare, 1250);
        assert.equal((await api("/admin/buses/" + bus._id, { method: "PATCH", body: { ...busInput, route: route._id, fare: 2000 } })).status, 409);
        assert.equal((await api("/admin/routes/" + route._id, { method: "PATCH", body: { ...routeInput, duration: 360 } })).status, 409);
    });
    await t.test("booking amount is server-calculated and stale quotes are rejected", async () => {
        const body = { busId: bus._id, travelDate, seats: ["1"], passengers: [{ name: "Passenger", age: 30, gender: "OTHER", seat: "1" }], expectedAmount: 1 };
        assert.notEqual((await api("/bookings", { token: userToken, method: "POST", body })).status, 201);
        const result = await api("/bookings", { token: userToken, method: "POST", body: { ...body, expectedAmount: 1250 } });
        assert.equal(result.status, 201);
        booking = result.data.result;
        assert.equal(booking.totalAmount, 1250);
        assert.equal(booking.status, "CONFIRMED");
    });
    await t.test("booking history protects bus and route details", async () => {
        for (const patch of [{ departureTime: "10:00" }, { seatLayout: [["A","2","","3","4"]] }, { operator: "Changed" }]) {
            assert.equal((await api("/admin/buses/" + bus._id, { method: "PATCH", body: { ...busInput, route: route._id, ...patch } })).status, 409);
        }
        assert.equal((await api("/admin/routes/" + route._id, { method: "PATCH", body: { ...routeInput, to: "Mumbai" } })).status, 409);
    });
    await t.test("fare updates do not rewrite historical booking amounts", async () => {
        assert.equal((await api("/admin/buses/" + bus._id, { method: "PATCH", body: { ...busInput, route: route._id, fare: 1400 } })).status, 200);
        assert.equal((await Booking.findById(booking._id)).totalAmount, 1250);
    });
    await t.test("booking details, filters and user history work without exposing passwords", async () => {
        const list = await api("/admin/bookings?q=passenger&from=" + travelDate + "&to=" + travelDate + "&status=CONFIRMED&bus=" + bus._id + "&user=" + user._id);
        assert.equal(list.data.items.length, 1);
        assert.equal(list.data.items[0].user.password, undefined);
        assert.equal((await api("/admin/bookings/" + booking._id)).data.passengers[0].seat, "1");
        const users = await api("/admin/users?q=passenger");
        assert.equal(users.data.items.length, 1);
        assert.equal(users.data.items[0].password, undefined);
    });
    await t.test("dashboard uses database totals and does not invent collected revenue", async () => {
        const result = await api("/admin/dashboard");
        assert.equal(result.data.bookings, 1);
        assert.equal(result.data.bookingValue, 1250);
        assert.equal(result.data.collectedRevenue, null);
        assert.equal(result.data.trends.length, 30);
        assert.equal(result.data.trends.reduce((n,d) => n + d.count, 0), 1);
    });
    await t.test("cannot complete a future trip or perform invalid status transitions", async () => {
        assert.equal((await api("/admin/bookings/" + booking._id + "/status", { method: "PATCH", body: { status: "COMPLETED" } })).status, 409);
        assert.equal((await api("/admin/bookings/" + booking._id + "/status", { method: "PATCH", body: { status: "PENDING" } })).status, 400);
    });
    await t.test("admin cancellation atomically frees seats and cannot be reversed", async () => {
        assert.equal((await api("/admin/bookings/" + booking._id + "/status", { method: "PATCH", body: { status: "CANCELLED" } })).status, 200);
        assert.equal((await Reservation.findOne({ bus: bus._id, seatNumber: "1" })).status, "AVAILABLE");
        assert.equal((await api("/admin/dashboard")).data.bookingValue, 0);
        assert.equal((await api("/admin/bookings/" + booking._id + "/status", { method: "PATCH", body: { status: "CONFIRMED" } })).status, 409);
    });
    await t.test("blocking is enforced on existing tokens and admin accounts are protected", async () => {
        assert.equal((await api("/admin/users/" + user._id, { method: "PATCH", body: { isBlocked: true } })).status, 200);
        assert.equal((await api("/bookings", { token: userToken })).status, 401);
        assert.equal((await api("/auth/user", { token: userToken })).status, 401);
        assert.equal((await api("/admin/users/" + admin._id, { method: "PATCH", body: { isBlocked: true } })).status, 409);
        assert.equal((await api("/admin/users/" + user._id, { method: "PATCH", body: { isBlocked: false } })).status, 200);
        assert.equal((await api("/bookings", { token: userToken })).status, 200);
    });
    await t.test("deactivated routes hide services and reject new seat locks", async () => {
        assert.equal((await api("/admin/routes/" + route._id, { method: "PATCH", body: { ...routeInput, isActive: false } })).status, 200);
        assert.equal((await api("/buses/search?date=" + travelDate)).data.result.buses.length, 0);
        assert.notEqual((await api("/buses/" + bus._id + "/seats/lock", { token: userToken, method: "POST", body: { travelDate, seats: ["2"] } })).status, 200);
        await api("/admin/routes/" + route._id, { method: "PATCH", body: routeInput });
    });
    await t.test("simultaneous bookings cannot reserve the same seat twice", async () => {
        const body = { busId: bus._id, travelDate, seats: ["2"], passengers: [{ name: "Concurrent", age: 20, gender: "OTHER", seat: "2" }] };
        const results = await Promise.all([api("/bookings", { token: userToken, method: "POST", body }), api("/bookings", { token: userToken, method: "POST", body })]);
        assert.equal(results.filter(r => r.status === 201).length, 1);
        assert.equal(await Booking.countDocuments({ bus: bus._id, seats: "2", status: "CONFIRMED" }), 1);
    });

    await t.test("blocked users cannot log in with valid credentials", async () => {
        const password = randomBytes(16).toString("hex");
        const blocked = await User.create({ name: "Blocked login", email: "blocked@example.test", password, isBlocked: true });
        assert.equal((await api("/auth/login", { token: "", method: "POST", body: { email: blocked.email, password } })).status, 401);
        await User.deleteOne({ _id: blocked._id });
    });
    await t.test("pending bookings require intact reservations before confirmation", async () => {
        const pending = await Booking.create({ bookingNumber: "TEST-PENDING", bus: bus._id, user: user._id, travelDate: new Date(travelDate), seats: ["3"], passengers: [{ name: "Pending", age: 30, gender: "OTHER", seat: "3" }], totalAmount: 1400, status: "PENDING" });
        assert.equal((await api("/admin/bookings/" + pending._id + "/status", { method: "PATCH", body: { status: "CONFIRMED" } })).status, 409);
        await Reservation.create({ bus: bus._id, travelDate: new Date(travelDate), seatNumber: "3", status: "BOOKED", user: user._id });
        assert.equal((await api("/admin/bookings/" + pending._id + "/status", { method: "PATCH", body: { status: "CONFIRMED" } })).status, 200);
    });
    await t.test("past trips complete once and become terminal", async () => {
        const past = await Booking.create({ bookingNumber: "TEST-PAST", bus: bus._id, user: user._id, travelDate: new Date("2020-01-01"), seats: ["4"], passengers: [{ name: "Past", age: 40, gender: "OTHER", seat: "4" }], totalAmount: 850, status: "CONFIRMED" });
        assert.equal((await api("/admin/bookings/" + past._id + "/status", { method: "PATCH", body: { status: "COMPLETED" } })).status, 200);
        assert.equal((await api("/admin/bookings/" + past._id + "/status", { method: "PATCH", body: { status: "CANCELLED" } })).status, 409);
    });
    await t.test("legacy buses without new fields remain searchable and bookable", async () => {
        const legacyRoute = await Route.collection.insertOne({ from: "Legacy A", to: "Legacy B", duration: 120, stopes: [] });
        const legacy = await Bus.collection.insertOne({ operator: "Legacy", busNumber: "LEGACY", busType: "AC_SEATER", totalSeats: 1, seatLayout: [["L1"]], route: legacyRoute.insertedId });
        const result = await api("/buses/search?from=Legacy%20A&date=" + travelDate);
        assert.equal(result.data.result.buses.length, 1);
        assert.equal(result.data.result.buses[0].fare, 850);
        const hold = await api("/buses/" + legacy.insertedId + "/seats/lock", { token: userToken, method: "POST", body: { travelDate, seats: ["L1"] } });
        assert.equal(hold.status, 200);
        assert.equal(hold.data.data.fare, 850);
    });

    await t.test("customer cancellation still releases seats after admin changes", async () => {
        const current = await Booking.findOne({ bus: bus._id, seats: "2", status: "CONFIRMED" });
        assert.equal((await api("/bookings/" + current._id + "/cancel", { token: userToken, method: "PATCH" })).status, 200);
        assert.equal((await Reservation.findOne({ bus: bus._id, seatNumber: "2" })).status, "AVAILABLE");
    });
});
