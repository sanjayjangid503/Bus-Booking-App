import "dotenv/config";
import mongoose from "mongoose";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import User from "../../src/modules/users/User.model.js";

let muted = false;
const output = new Writable({ write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
} });
const prompt = createInterface({ input: process.stdin, output, terminal: true });
try {
    if (!process.stdin.isTTY) throw new Error("Run this command in an interactive terminal.");
    const name = (await prompt.question("Admin name: ")).trim();
    const email = (await prompt.question("Admin email: ")).trim().toLowerCase();
    process.stdout.write("Admin password (hidden, 12+ characters): ");
    muted = true;
    const password = await prompt.question("");
    muted = false;
    process.stdout.write("\n");
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid name and email.");
    if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) throw new Error("Password must have at least 12 characters and at most 72 UTF-8 bytes.");
    if (!process.env.DB_URL) throw new Error("Set DB_URL in Backend/.env.");
    await mongoose.connect(process.env.DB_URL);
    if (await User.exists({ email })) throw new Error("That email already exists. Use a new dedicated admin email.");
    const role = process.argv.includes("--super-admin") ? "SUPER_ADMIN" : "ADMIN";
    await User.create({ name, email, password, role, isBlocked: false });
    console.log(role + " created. Sign in at /admin/login.");
} catch (error) {
    console.error(error instanceof Error ? error.message : "Could not create admin");
    process.exitCode = 1;
} finally {
    muted = false;
    prompt.close();
    await mongoose.disconnect();
}
