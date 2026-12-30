import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../modules/auth/jwt.js";
import User from "../modules/users/User.model.js";
import type { UserRole } from "../modules/auth/auth.types.js";
declare global {
    namespace Express {
        interface Request { userId: string; userRole: UserRole; }
    }
}
export const protect = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : undefined;
    if (!token) return res.status(401).json({ success: false, message: "Not authorized, token missing" });
    try { req.userId = verifyToken(token); }
    catch { return res.status(401).json({ success: false, message: "Invalid or expired token" }); }
    try {
        const user = await User.findById(req.userId).select("role isBlocked");
        if (!user) return res.status(401).json({ success: false, message: "Invalid or expired token" });
        if (user.isBlocked) return res.status(401).json({ success: false, message: "Account is blocked" });
        req.userRole = user.role ?? "USER";
        next();
    } catch (error) { next(error); }
};
