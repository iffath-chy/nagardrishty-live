import { Router } from "express";
import { listAllReports, changeReportStatus, setUserRole } from "../controllers/admin.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();
router.use(requireAuth, requireAdmin);
router.get("/reports", listAllReports);
router.patch("/reports/:id/status", changeReportStatus);
router.patch("/users/:userId/role", setUserRole);
export default router;
