import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

process.env.JWT_SECRET = randomBytes(48).toString("hex");
const { default: app } = await import("../dist/app.js");
const { default: User } = await import("../dist/modules/users/User.model.js");
const { default: Bus } = await import("../dist/modules/fleet/Bus.model.js");
const { default: Route } = await import("../dist/modules/bus-routes/Route.model.js");
const { default: Booking } = await import("../dist/modules/bookings/Booking.model.js");
const { default: Reservation } = await import("../dist/modules/seat-inventory/seatReservation.model.js");
const { tokenGeneration } = await import("../dist/modules/auth/jwt.js");
const ui = process.env.ADMIN_TEST_URL ?? "http://localhost:3107";
const password = randomBytes(20).toString("hex");
let replica, server, browser;
try {
    replica = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: "8.2.1" } });
    await mongoose.connect(replica.getUri());
    await Promise.all([User.init(), Bus.init(), Route.init(), Booking.init(), Reservation.init()]);
    await User.create({ name: "Test Admin", email: "admin@example.test", password, role: "SUPER_ADMIN" });
    const customer = await User.create({ name: "Test Customer", email: "customer@example.test", password });
    server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    const api = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({
        executablePath: process.env.PLAYWRIGHT_CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
        headless: true
    });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/\/api\//, async route => {
        const request = route.request(), url = new URL(request.url());
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
        const response = await fetch(api + url.pathname + url.search, {
            method: request.method(), headers: { "content-type": "application/json", ...(request.headers().authorization ? { authorization: request.headers().authorization } : {}) },
            ...(request.postData() ? { body: request.postData() } : {})
        });
        await route.fulfill({ status: response.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: await response.text() });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(ui + "/admin");
    await page.getByRole("heading", { name: "Admin sign in" }).waitFor();
    await page.getByLabel("Email", { exact: true }).fill("admin@example.test");
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("heading", { name: "Overview", exact: true }).waitFor();
    await page.getByText("Collected revenue: unavailable.", { exact: true }).waitFor();
    await page.getByRole("link", { name: "Routes", exact: true }).click();
    await page.getByRole("button", { name: "Add route", exact: true }).click();
    await page.getByLabel("Origin", { exact: true }).fill("Jaipur");
    await page.getByLabel("Destination", { exact: true }).fill("Delhi");
    await page.getByLabel("Boarding points", { exact: false }).fill("Central stand");
    await page.getByLabel("Dropping points", { exact: false }).fill("Main terminal");
    await page.getByRole("button", { name: "Save route", exact: true }).click();
    await page.getByRole("cell", { name: "Jaipur → Delhi", exact: true }).waitFor();
    await page.getByRole("link", { name: "Buses & schedules", exact: true }).click();
    await page.getByRole("button", { name: "Add bus", exact: true }).click();
    await page.getByLabel("Operator", { exact: true }).fill("BusGo Express");
    await page.getByLabel("Registration number", { exact: true }).fill("RJ-TEST-1");
    await page.getByRole("button", { name: "Jaipur → Delhi", exact: true }).click();
    await page.getByLabel("Fare per seat (INR)", { exact: true }).fill("1250");
    await page.getByRole("button", { name: "Save bus", exact: true }).click();
    await page.getByText("BusGo Express", { exact: true }).waitFor();
    assert.equal(await Bus.countDocuments({ fare: 1250 }), 1);
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Amenities (comma separated)", { exact: true }).fill("Water, Wi-Fi");
    await page.getByRole("button", { name: "Save bus", exact: true }).click();
    await page.getByRole("heading", { name: "Edit bus & schedule" }).waitFor({ state: "hidden" });
    assert.deepEqual((await Bus.findOne()).amenities, ["Water", "Wi-Fi"]);
    await page.getByRole("button", { name: "Deactivate", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByRole("button", { name: "Activate", exact: true }).waitFor();
    await page.getByRole("button", { name: "Activate", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByRole("button", { name: "Deactivate", exact: true }).waitFor();
    const bus = await Bus.findOne();
    const travelDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0,10);
    const booked = await fetch(api + "/api/bookings", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tokenGeneration(String(customer._id)) }, body: JSON.stringify({
        busId: String(bus._id), travelDate, seats: ["1"], passengers: [{ name: "Test Customer", age: 30, gender: "OTHER", seat: "1" }], expectedAmount: 1250
    }) });
    assert.equal(booked.status, 201);
    await page.getByRole("link", { name: "Bookings", exact: true }).click();
    await page.getByRole("button", { name: "Details", exact: true }).click();
    await page.getByText("Payment: not tracked.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByText("Cancelled", { exact: true }).waitFor();
    await page.getByRole("link", { name: "Users", exact: true }).click();
    await page.getByLabel("Search users", { exact: true }).fill("customer@example.test");
    await page.getByRole("button", { name: "History", exact: true }).click();
    await page.getByRole("heading", { name: "Booking history for Test Customer" }).waitFor();
    await page.getByRole("button", { name: "Block", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click();
    await page.getByRole("button", { name: "Unblock", exact: true }).waitFor();
    assert.equal((await User.findById(customer._id)).isBlocked, true);
    await page.getByRole("link", { name: "Overview", exact: true }).click();
    await page.getByText("Collected revenue: unavailable.", { exact: true }).waitFor();
    await mkdir("test-artifacts", { recursive: true });
    await page.screenshot({ path: "test-artifacts/admin-desktop.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "test-artifacts/admin-mobile.png", fullPage: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "Mobile page must not overflow");
    await page.getByRole("link", { name: "Profile", exact: true }).first().click();
    await page.getByLabel("Display name").fill("Operations Admin");
    await page.getByRole("button", { name: "Save profile" }).click();
    await page.getByText("Profile updated", { exact: true }).waitFor();
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await page.getByLabel("Recipient email").fill("invited@example.test");
    await page.getByRole("button", { name: "Create invitation" }).click();
    const code = await page.getByLabel("Invitation code").inputValue();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.getByRole("link", { name: "Create an account", exact: true }).click();
    const registration = page.locator("form:visible").filter({ has: page.getByRole("button", { name: "Create admin account", exact: true }) });
    await registration.getByLabel("Name", { exact: true }).fill("Invited Admin");
    await registration.getByLabel("Email", { exact: true }).fill("invited@example.test");
    await registration.getByLabel("Invitation code", { exact: true }).fill(code);
    await registration.getByLabel("Password", { exact: true }).fill(password);
    await registration.getByRole("button", { name: "Create admin account", exact: true }).click();
    await page.getByRole("link", { name: "Go to admin sign in", exact: true }).waitFor();
    await page.goto(ui + "/admin/users");
    await page.getByRole("heading", { name: "Admin sign in" }).waitFor();

    await page.goto(ui + "/super-admin/roles");
    await page.getByRole("heading", { name: "Super Admin sign in", exact: true }).waitFor();
    const signIn = async email => {
        await page.getByLabel("Email", { exact: true }).fill(email);
        await page.getByLabel("Password", { exact: true }).fill(password);
        await page.getByRole("button", { name: "Sign in", exact: true }).click();
    };
    await signIn("invited@example.test");
    await page.getByText("Invalid administrator credentials", { exact: true }).waitFor();
    await signIn("admin@example.test");
    await page.getByRole("navigation", { name: "Super Admin navigation" }).waitFor();
    await page.getByRole("link", { name: "Roles & permissions" }).click();
    await page.getByRole("heading", { name: "Roles and permissions" }).waitFor();
    await page.getByRole("checkbox", { name: "dashboard", exact: false }).waitFor();
    await page.getByRole("link", { name: "Audit logs", exact: true }).click();
    await page.getByRole("heading", { name: "Audit logs", exact: true }).waitFor();
    await page.getByRole("table").waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS: admin login, route/bus create/edit, activation, booking cancellation, user history/blocking, sign-out protection, desktop/mobile rendering, Super Admin login and route access.");
} finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
    if (replica) await replica.stop();
}
