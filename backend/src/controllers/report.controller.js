import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "../config/supabase.js";
import { asyncHandler, sendSuccess, httpError } from "../utils/http.js";
import { findPotentialDuplicates } from "../services/duplicate.service.js";
import { calculatePriority } from "../services/priority.service.js";
import { attachCommunityData } from "../services/enrich.service.js";

const REPORT_FIELDS = "id, user_id, title, description, category, location_name, latitude, longitude, image_url, status, severity, priority_score, ai_summary, ai_recommended_action, ai_confidence, ai_safety_concern, ai_reasoning, ai_model, ai_analyzed_at, created_at, updated_at";
export const createReport = asyncHandler(async (req, res) => {
  const { title, description, category, locationName, latitude, longitude } = req.body || {};
  if (!title?.trim() || !description?.trim() || !category?.trim()) {
    throw httpError("title, description and category are required.");
  }
  const lat = latitude === "" || latitude == null ? null : Number(latitude);
  const lng = longitude === "" || longitude == null ? null : Number(longitude);
  if ((lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) ||
      (lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180))) {
    throw httpError("Latitude or longitude is invalid.");
  }

  let imageUrl = null;
  if (req.file) {
    const ext = (req.file.mimetype.split("/")[1] || "jpg").replace("jpeg", "jpg");
    const path = `${req.user.id}/${Date.now()}-${randomUUID()}.${ext}`;
    const { error: uploadError } = await supabaseAdmin.storage
      .from("civic-reports").upload(path, req.file.buffer, {
        contentType: req.file.mimetype, upsert: false
      });
    if (uploadError) throw uploadError;
    const { data } = supabaseAdmin.storage.from("civic-reports").getPublicUrl(path);
    imageUrl = data.publicUrl;
  }

  const { data, error } = await supabaseAdmin.from("reports").insert({
    user_id: req.user.id,
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    location_name: locationName?.trim() || null,
    latitude: lat,
    longitude: lng,
    image_url: imageUrl
  }).select(REPORT_FIELDS).single();
  if (error) throw error;

  const duplicates = await findPotentialDuplicates(data);
  sendSuccess(res, { report: data, potentialDuplicates: duplicates }, 201);
});

export const listReports = asyncHandler(async (req, res) => {
  const { category, status, mine, limit = "50", offset = "0" } = req.query;
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const safeOffset = Math.max(Number(offset) || 0, 0);
  let query = supabaseAdmin.from("reports").select(REPORT_FIELDS).order("created_at", { ascending: false })
    .range(safeOffset, safeOffset + safeLimit - 1);
  if (category) query = query.eq("category", category);
  if (status) query = query.eq("status", status);
  if (mine === "true") query = query.eq("user_id", req.user.id);
  const { data, error } = await query;
  if (error) throw error;
  sendSuccess(res, { reports: await attachCommunityData(data, req.user.id) });
});

export const getReport = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from("reports").select(REPORT_FIELDS)
    .eq("id", req.params.id).maybeSingle();
  if (error) throw error;
  if (!data) throw httpError("Report not found.", 404);
  if (data.user_id !== req.user.id && req.user.profile?.role !== "admin") {
    throw httpError("You cannot view this report.", 403);
  }
  const [report] = await attachCommunityData([data], req.user.id);
  // The existing report_updates table powers a transparent status timeline.
  const { data: updates, error: updatesError } = await supabaseAdmin
    .from("report_updates")
    .select("id, old_status, new_status, note, created_at")
    .eq("report_id", req.params.id)
    .order("created_at", { ascending: true });
  if (updatesError) throw updatesError;
  sendSuccess(res, { report, updates: updates || [] });
});

export const updateReportStatus = asyncHandler(async (req, res) => {
  const allowed = ["submitted", "under_review", "in_progress", "resolved", "rejected"];
  const { status, adminNote } = req.body || {};
  if (!allowed.includes(status)) throw httpError(`status must be one of: ${allowed.join(", ")}`);
  const { data: current, error: fetchError } = await supabaseAdmin.from("reports")
    .select("id, status").eq("id", req.params.id).maybeSingle();
  if (fetchError) throw fetchError;
  if (!current) throw httpError("Report not found.", 404);

  const { data, error } = await supabaseAdmin.from("reports").update({
    status, updated_at: new Date().toISOString()
  }).eq("id", req.params.id).select(REPORT_FIELDS).single();
  if (error) throw error;

  await supabaseAdmin.from("report_updates").insert({
    report_id: data.id, actor_id: req.user.id, old_status: current.status,
    new_status: status, note: adminNote || null
  });
  await supabaseAdmin.from("notifications").insert({
    user_id: data.user_id, report_id: data.id,
    message: `Your report "${data.title}" status changed to ${status.replaceAll("_", " ")}.`
  });
  sendSuccess(res, { report: data });
});

export const getMyReports = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from("reports").select(REPORT_FIELDS)
    .eq("user_id", req.user.id).order("created_at", { ascending: false });
  if (error) throw error;
  sendSuccess(res, { reports: await attachCommunityData(data, req.user.id) });
});

export const verifyReport = asyncHandler(async (req, res) => {
  const { confirmation } = req.body || {};
  if (typeof confirmation !== "boolean") throw httpError("confirmation must be true or false.");
  if (req.params.id === req.user.id) { /* IDs are checked below against report owner */ }
  const { data: report, error: reportError } = await supabaseAdmin.from("reports")
    .select("id,user_id").eq("id", req.params.id).maybeSingle();
  if (reportError) throw reportError;
  if (!report) throw httpError("Report not found.", 404);
  if (report.user_id === req.user.id) throw httpError("You cannot verify your own report.", 403);

  const { error } = await supabaseAdmin.from("verifications").upsert({
    report_id: req.params.id, user_id: req.user.id, confirmation
  }, { onConflict: "report_id,user_id" });
  if (error) throw error;
  sendSuccess(res, { message: "Your community verification was recorded." });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from("notifications").select("*")
    .eq("user_id", req.user.id).order("created_at", { ascending: false }).limit(50);
  if (error) throw error;
  sendSuccess(res, { notifications: data });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from("notifications").update({ is_read: true })
    .eq("id", req.params.id).eq("user_id", req.user.id).select("*").maybeSingle();
  if (error) throw error;
  if (!data) throw httpError("Notification not found.", 404);
  sendSuccess(res, { notification: data });
});
