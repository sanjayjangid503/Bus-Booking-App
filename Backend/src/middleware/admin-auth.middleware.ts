
import type { Request, Response, NextFunction } from "express";
import { verifyAdminSession } from "../modules/auth/admin-account.service.js";
import { ensure } from "../modules/governance/admin-validation.js";
import { isAdminToken } from "../modules/auth/admin-account.validator.js";

declare global {
    namespace Express {
        interface Request {
            adminSession: Awaited<ReturnType<typeof verifyAdminSession>>;
        }
    }
}

export async function protectAdmin(req: Request, _res: Response, next: NextFunction) {
    const authorization = req.get("authorization");
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
    ensure(isAdminToken(token), "Administrator sign-in required", 401);
    req.adminSession = await verifyAdminSession(token);
    req.userId = req.adminSession.user._id;
    next();
}

export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction) {
    ensure(req.adminSession.role === "SUPER_ADMIN", "Super Admin access required", 403);
    next();
}
