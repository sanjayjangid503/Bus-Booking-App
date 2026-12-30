import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { protectAdmin, requireSuperAdmin } from "../middleware/admin-auth.middleware.js";
import { auditMutation } from "../middleware/admin-policy.js";

import * as controller from "../modules/governance/super-admin.controller.js";
import { listUsers } from "../modules/governance/admin.controller.js";

const router = Router();
router.use((_req,res,next) => { res.setHeader("Cache-Control","no-store"); next(); });
const limiter = rateLimit({ windowMs: 900000, limit: 30, message: {message:"Too many attempts"} });
router.post("/login", limiter, controller.login);
router.post("/requests", limiter, controller.apply);
router.use(protectAdmin, requireSuperAdmin, auditMutation);
router.get("/dashboard", controller.dashboard);
router.get("/accounts", listUsers);
router.get("/requests", controller.listApplications);
router.post("/requests/:id", controller.reviewApplication);
router.post("/admins", controller.createAdmin);
router.patch("/accounts/:id", controller.updateAccount);
router.get("/policy", controller.getPolicy);
router.patch("/policy", controller.updatePolicy);
router.get("/audit-logs", controller.listAuditLogs);
export default router;
