import multer from "multer";
import { calculatePriority } from "../services/priority.service.js";
import { asyncHandler, sendSuccess, httpError } from "../utils/http.js";
import { analyzeCivicIssue } from "../services/ai.service.js";
import { supabaseAdmin } from "../config/supabase.js";
import { findPotentialDuplicates } from "../services/duplicate.service.js";

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(httpError("Only JPEG, PNG and WEBP images are allowed."));
    }
    callback(null, true);
  }
}).single("image");

export const analyzeIssue = asyncHandler(async (req, res) => {
  const { title, description } = req.body || {};
  if (!title?.trim() && !description?.trim() && !req.file) {
    throw httpError("Provide a title, description or image for analysis.");
  }
  const analysis = await analyzeCivicIssue({
    title, description,
    imageBuffer: req.file?.buffer,
    mimeType: req.file?.mimetype
  });
  sendSuccess(res, { analysis, note: "AI output is an assistive assessment and must be reviewed by a human." });
});

export const analyzeSavedReport = asyncHandler(async (req, res) => {
  const { data: report, error } = await supabaseAdmin.from("reports")
    .select("*").eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!report) throw httpError("Report not found.", 404);
  if (report.user_id !== req.user.id && req.user.profile?.role !== "admin") {
    throw httpError("You cannot analyze this report.", 403);
  }
  const analysis = await analyzeCivicIssue({ title: report.title, description: report.description });
  const { count: confirmations, error: verificationError } =
  await supabaseAdmin
    .from("verifications")
    .select("id", { count: "exact", head: true })
    .eq("report_id", report.id)
    .eq("confirmation", true);

if (verificationError) throw verificationError;

const priority = calculatePriority(
  { ...report, severity: analysis.severity },
  confirmations || 0);
  const { error: updateError } = await supabaseAdmin.from("reports").update({
    category: analysis.category, severity: analysis.severity,priority_score: priority.score,
    ai_summary: analysis.summary, ai_recommended_action: analysis.recommendedAction,
    ai_confidence: analysis.confidence, ai_safety_concern: analysis.safetyConcern,
    ai_reasoning: analysis.reasoning, ai_model: analysis.model,
    ai_analyzed_at: new Date().toISOString()
  }).eq("id", report.id);
  if (updateError) throw updateError;
  const updatedReport = { ...report, ...analysis };
  const potentialDuplicates = await findPotentialDuplicates(updatedReport);
  sendSuccess(res, { analysis, potentialDuplicates });
});
