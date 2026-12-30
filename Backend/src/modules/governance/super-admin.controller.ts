import type { Request, Response } from "express";
import { capabilities } from "./capabilities.js";
import mongoose from "mongoose";
import User from "../users/User.model.js";
import { Application, Audit, Policy } from "./Governance.model.js";
import { adminEmail, adminPassword } from "../auth/admin-account.validator.js";
import { ensure, text, objectId, bool } from "./admin-validation.js";
import { jsonBody, pageInfo, pagination } from "./admin-request.validator.js";
import { issueInvite, loginAdmin } from "../auth/admin-account.service.js";
import { dashboard as dashboardStats } from "./admin.service.js";

export async function login(req: Request, res: Response) {
    const body = jsonBody(req);
    res.json(await loginAdmin(adminEmail(body.email), adminPassword(body.password), true));
}

export async function apply(req: Request, res: Response) {
    const body = jsonBody(req);
    ensure((await Policy.findById("global"))?.acceptRequests !== false, "Applications are closed", 403);
    const email = adminEmail(body.email);
    const name = text(body.name,"Name");
    await Application.updateOne({email}, {$setOnInsert:{email,name,status:"PENDING"}}, {upsert:true});
    res.status(202).json({message:"Application received"});
}

export async function dashboard(_req: Request, res: Response) {
    res.json(await dashboardStats());
}

export async function listApplications(req: Request, res: Response) {
    const {page,limit,skip} = pageInfo(req);
    const filter = {status:"PENDING"};
    res.json({items:await Application.find(filter).sort({_id:1}).skip(skip).limit(limit),pagination:pagination(await Application.countDocuments(filter),page,limit)});
}

export async function reviewApplication(req: Request, res: Response) {
    const {decision} = jsonBody(req);
    ensure(decision === "APPROVED" || decision === "REJECTED","Invalid decision");
    const id = objectId(req.params.id);
    const result = await mongoose.connection.transaction(async session => {
        const application = await Application.findOneAndUpdate({_id:id,status:"PENDING"}, {status:decision}, {session});
        ensure(application,"Request already reviewed or missing",409);
        return decision === "APPROVED" ? await issueInvite(application.email,req.userId,session) : {message:"Application rejected"};
    });
    res.json(result);
}

export async function createAdmin(req: Request, res: Response) {
    const body = jsonBody(req);
    const user = await User.create({email:adminEmail(body.email),name:text(body.name,"Name"),password:adminPassword(body.password,12),role:"ADMIN"});
    res.status(201).json({id:user.id});
}

export async function updateAccount(req: Request, res: Response) {
    const body = jsonBody(req);
    const update: Record<string,unknown> = {};
    if (body.role !== undefined) {
        ensure(body.role === "USER" || body.role === "ADMIN","Choose a customer or admin role");
        update.role = body.role;
    }
    if (body.status !== undefined) {
        ensure(["ACTIVE","INACTIVE","SUSPENDED"].includes(String(body.status)) && typeof body.status === "string","Invalid status");
        update.accountStatus = body.status;
        update.isBlocked = body.status !== "ACTIVE";
    }
    ensure(Object.keys(update).length,"No account changes supplied");
    const result = await User.updateOne({_id:objectId(req.params.id),role:{$ne:"SUPER_ADMIN"}},{$set:update,$inc:{adminAuthVersion:1}});
    ensure(result.matchedCount,"Account unavailable or protected",409);
    res.json({message:"Account updated"});
}

export async function getPolicy(_req: Request, res: Response) {
    const policy = await Policy.findById("global");
    res.json({available:capabilities,permissions:policy?.permissions ?? capabilities,acceptRequests:policy?.acceptRequests ?? true});
}

export async function updatePolicy(req: Request, res: Response) {
    const body = jsonBody(req);
    const updates: Record<string,unknown> = {};
    if (body.permissions !== undefined) {
        ensure(Array.isArray(body.permissions) && body.permissions.every(p => capabilities.includes(p)),"Invalid permissions");
        updates.permissions = [...new Set(body.permissions)];
    }
    if (body.acceptRequests !== undefined) updates.acceptRequests = bool(body.acceptRequests);
    ensure(Object.keys(updates).length,"No changes supplied");
    await Policy.updateOne({_id:"global"},{$set:updates},{upsert:true});
    res.json({message:"Settings saved"});
}

export async function listAuditLogs(req: Request, res: Response) {
    const {page,limit,skip} = pageInfo(req);
    res.json({items:await Audit.find().sort({_id:-1}).skip(skip).limit(limit),pagination:pagination(await Audit.countDocuments(),page,limit)});
}
