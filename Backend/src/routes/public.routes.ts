import { Router } from "express";
import auth from "./auth.routes.js";
import bus from "./bus.route.js";

const router = Router();
router.use("/auth", auth);
router.use("/buses", bus);
export default router;
