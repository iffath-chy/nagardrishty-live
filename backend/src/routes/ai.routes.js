import { Router } from "express";
import { analyzeIssue, analyzeSavedReport, uploadImage } from "../controllers/ai.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
const router = Router();
router.use(requireAuth);
router.post("/analyze", uploadImage, analyzeIssue);
router.post("/reports/:id/analyze", analyzeSavedReport);
export default router;
