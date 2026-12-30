import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import AdminInvite from "./AdminInvite.model.js";
import AdminSession from "./AdminSession.model.js";
import User from "../users/User.model.js";
import { isAdminRole, type IUser } from "./auth.types.js";
import { ensure } from "../governance/admin-validation.js";

const SESSION_MS = 8 * 60 * 60 * 1000;
const INVITE_MS = 24 * 60 * 60 * 1000;
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");
const timingHash = bcrypt.hash(newToken(), 12);

function profile(user: Pick<IUser, "name" | "email" | "role"> & { id: string }) {
    return { _id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function loginAdmin(email: string, password: string, superOnly = false) {
    const user = await User.findOne({ email }).select("+password +adminAuthVersion");
    const matches = await bcrypt.compare(password, user?.password ?? await timingHash);
    ensure(matches && user && (!superOnly || user.role === "SUPER_ADMIN") && !user.isBlocked && isAdminRole(user.role), "Invalid administrator credentials", 401);
    const token = newToken();
    const expiresAt = new Date(Date.now() + SESSION_MS);
    await AdminSession.create({ user: user._id, tokenHash: tokenHash(token), authVersion: user.adminAuthVersion ?? 0, expiresAt });
    return { token, expiresAt, user: profile(user) };
}

export async function verifyAdminSession(token: string) {
    const session = await AdminSession.findOne({ tokenHash: tokenHash(token), expiresAt: { $gt: new Date() } });
    ensure(session, "Admin session has expired or been revoked", 401);
    const user = await User.findById(session.user).select("+adminAuthVersion");
    ensure(user && !user.isBlocked && isAdminRole(user.role) && (user.adminAuthVersion ?? 0) === session.authVersion,
        "Admin session has expired or been revoked", 401);
    return { id: session.id as string, expiresAt: session.expiresAt, user: profile(user), role: user.role, authVersion: session.authVersion };
}

export async function issueInvite(email: string, issuedBy: string, session: mongoose.ClientSession | null = null) {
    ensure(!(await User.exists({ email })), "An account already exists for this email", 409);
    const token = newToken();
    const expiresAt = new Date(Date.now() + INVITE_MS);
    await AdminInvite.create([{ email, tokenHash: tokenHash(token), issuedBy, expiresAt }], { session });
    return { email, token, expiresAt };
}

export async function registerAdmin(input: { name: string; email: string; password: string; invitation: string }) {
    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const now = new Date();
            const invite = await AdminInvite.findOneAndUpdate(
                { email: input.email, tokenHash: tokenHash(input.invitation), expiresAt: { $gt: now }, usedAt: null },
                { $set: { usedAt: now } },
                { session },
            );
            ensure(invite, "Invitation is invalid, expired, or already used", 400);
            const issuer = await User.exists({ _id: invite.issuedBy, role: "SUPER_ADMIN", isBlocked: { $ne: true } }).session(session);
            ensure(issuer, "Invitation is no longer valid", 400);
            ensure(!(await User.exists({ email: input.email }).session(session)), "An account already exists for this email", 409);
            await User.create([{ name: input.name, email: input.email, password: input.password, role: "ADMIN" }], { session });
        });
    } finally {
        await session.endSession();
    }
}

export async function updateAdminProfile(userId: string, name: string) {
    const user = await User.findByIdAndUpdate(userId, { name }, { returnDocument: "after", runValidators: true });
    ensure(user, "Administrator account could not be found", 404);
    return profile(user);
}

export async function changeAdminPassword(userId: string, currentPassword: string, password: string) {
    const user = await User.findById(userId).select("+password");
    ensure(user && await bcrypt.compare(currentPassword, user.password), "Current password is incorrect");
    const updated = await User.updateOne(
        { _id: userId, password: user.password },
        { $set: { password: await bcrypt.hash(password, 12) }, $inc: { adminAuthVersion: 1 } },
    );
    ensure(updated.modifiedCount === 1, "Your password changed. Sign in again.", 409);
}

export async function listAdminSessions(userId: string, currentId: string, authVersion: number) {
    const sessions = await AdminSession.find({ user: userId, authVersion, expiresAt: { $gt: new Date() } })
        .select("createdAt expiresAt").sort({ createdAt: -1 });
    return sessions.map(session => ({
        id: session.id as string, createdAt: session.createdAt, expiresAt: session.expiresAt, current: session.id === currentId,
    }));
}

export async function revokeAdminSession(userId: string, sessionId: string) {
    const removed = await AdminSession.deleteOne({ _id: sessionId, user: userId });
    ensure(removed.deletedCount, "Session could not be found", 404);
}
