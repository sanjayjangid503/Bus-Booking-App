
import type { Request, Response } from "express";
import * as accounts from "./admin-account.service.js";
import { ensure, objectId, text } from "../governance/admin-validation.js";
import { adminEmail, adminPassword, isAdminToken } from "./admin-account.validator.js";
import { jsonBody } from "../governance/admin-request.validator.js";

export async function login(req: Request, res: Response) {
    const body = jsonBody(req);
    res.json(await accounts.loginAdmin(adminEmail(body.email), adminPassword(body.password)));
}

export async function register(req: Request, res: Response) {
    const body = jsonBody(req);
    ensure(isAdminToken(body.invitation), "Enter a valid invitation code");
    await accounts.registerAdmin({
        name: text(body.name, "Name"), email: adminEmail(body.email),
        password: adminPassword(body.password, 12), invitation: body.invitation,
    });
    res.status(201).json({ message: "Administrator account created" });
}

export function currentSession(req: Request, res: Response) {
    const { user, expiresAt } = req.adminSession;
    res.json({ user, expiresAt });
}

export async function logout(req: Request, res: Response) {
    await accounts.revokeAdminSession(req.userId, req.adminSession.id);
    res.sendStatus(204);
}

export async function updateProfile(req: Request, res: Response) {
    res.json(await accounts.updateAdminProfile(req.userId, text(jsonBody(req).name, "Name")));
}

export async function updatePassword(req: Request, res: Response) {
    const body = jsonBody(req);
    const password = adminPassword(body.password, 12);
    const current = adminPassword(body.currentPassword);
    ensure(password !== current, "Choose a different password");
    await accounts.changeAdminPassword(req.userId, current, password);
    res.sendStatus(204);
}

export async function listSessions(req: Request, res: Response) {
    res.json(await accounts.listAdminSessions(req.userId, req.adminSession.id, req.adminSession.authVersion));
}

export async function revokeSession(req: Request, res: Response) {
    await accounts.revokeAdminSession(req.userId, objectId(req.params.id));
    res.sendStatus(204);
}

export async function createInvite(req: Request, res: Response) {
    res.status(201).json(await accounts.issueInvite(adminEmail(jsonBody(req).email), req.userId));
}
