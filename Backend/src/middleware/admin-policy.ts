import type { RequestHandler } from "express";
import { Audit, Policy } from "../modules/governance/Governance.model.js";
import { ensure } from "../modules/governance/admin-validation.js";

import { capabilities, resources } from "../modules/governance/capabilities.js";

export const enforcePolicy: RequestHandler = async (req, _res, next) => {
    const resource = req.path.split("/")[1];
    if (req.adminSession.role === "ADMIN" && resources.some(key => key === resource)) {
        const permission = resource + (req.method === "GET" || req.method === "HEAD" ? ".read" : ".write");
        const policy = await Policy.findById("global");
        ensure((policy?.permissions ?? capabilities).includes(permission), "Permission denied", 403);
    }
    next();
};

export const auditMutation: RequestHandler = async (req, res, next) => {
    if (["GET","HEAD","OPTIONS"].includes(req.method)) return next();
    const event = await Audit.create({ actor: req.adminSession.user.email, action: req.method + " " + req.baseUrl + req.path });
    res.once("finish", () => {
        void Audit.updateOne({ _id: event._id }, { result: res.statusCode }).catch(() => console.error("Audit outcome update failed"));
    });
    next();
};
