import { Router } from "express";
import { getAnalytics } from "../controllers/analytics.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();
router.get("/", requireAuth, requireAdmin, getAnalytics);
export default router;
