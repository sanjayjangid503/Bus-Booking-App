import { Router } from "express";
import bookings from "./booking.routes.js";

const router = Router();
router.use("/bookings", bookings);
export default router;
