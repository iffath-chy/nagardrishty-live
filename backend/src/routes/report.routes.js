import { Router } from "express";
import {
  createReport, listReports, getReport, updateReportStatus, getMyReports,
  verifyReport, getNotifications, markNotificationRead
} from "../controllers/report.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";
import { uploadImage } from "../controllers/ai.controller.js";
const router = Router();
router.use(requireAuth);
router.get("/", listReports);
router.post("/", uploadImage, createReport);
router.get("/mine", getMyReports);
router.get("/notifications", getNotifications);
router.patch("/notifications/:id/read", markNotificationRead);
router.post("/:id/verify", verifyReport);
router.patch("/:id/status", requireAdmin, updateReportStatus);
router.get("/:id", getReport);
export default router;
