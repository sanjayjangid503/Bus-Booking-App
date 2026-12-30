import { enforcePolicy, auditMutation } from "../middleware/admin-policy.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import * as account from "../modules/auth/admin-account.controller.js";
import * as admin from "../modules/governance/admin.controller.js";
import { protectAdmin, requireSuperAdmin } from "../middleware/admin-auth.middleware.js";
import { ensure } from "../modules/governance/admin-validation.js";

const router = Router();
const authenticationLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many attempts. Try again in 15 minutes." },
});

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    const allowed = ["q", "page", "limit", "active", "status", "bus", "user", "from", "to", "blocked", "role"];
    ensure(Object.keys(req.query).every(key => allowed.includes(key)), "Unknown query parameter");
    next();
});

router.post("/auth/login", authenticationLimit, account.login);
router.post("/auth/register", authenticationLimit, account.register);
router.use(protectAdmin, auditMutation, enforcePolicy);
router.get("/auth/session", account.currentSession);
router.post("/auth/logout", account.logout);
router.patch("/profile", account.updateProfile);
router.patch("/settings/password", authenticationLimit, account.updatePassword);
router.get("/settings/sessions", account.listSessions);
router.delete("/settings/sessions/:id", account.revokeSession);
router.post("/settings/invitations", requireSuperAdmin, account.createInvite);

router.get("/dashboard", admin.getDashboard);
router.get("/buses", admin.listBuses);
router.post("/buses", admin.createBus);
router.patch("/buses/:id", admin.updateBus);
router.get("/routes", admin.listRoutes);
router.post("/routes", admin.createRoute);
router.patch("/routes/:id", admin.updateRoute);
router.get("/bookings", admin.listBookings);
router.get("/bookings/:id", admin.getBooking);
router.patch("/bookings/:id/status", admin.updateBooking);
router.get("/users", admin.listUsers);
router.patch("/users/:id", admin.updateUser);

export default router;
