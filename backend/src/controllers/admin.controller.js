import { supabaseAdmin } from "../config/supabase.js";
import { asyncHandler, sendSuccess, httpError } from "../utils/http.js";
import { calculatePriority } from "../services/priority.service.js";

export const listAllReports = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from("reports").select("*")
    .order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  const reports = await Promise.all((data || []).map(async (report) => {
    const { count } = await supabaseAdmin.from("verifications").select("*", { count: "exact", head: true })
      .eq("report_id", report.id).eq("confirmation", true);
    return { ...report, priority: calculatePriority(report, count || 0) };
  }));
  reports.sort((a, b) => b.priority.score - a.priority.score);
  sendSuccess(res, { reports });
});

export const changeReportStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body || {};
  const allowed = ["submitted", "under_review", "in_progress", "resolved", "rejected"];
  if (!allowed.includes(status)) throw httpError(`status must be one of: ${allowed.join(", ")}`);
  const { data: old, error: oldError } = await supabaseAdmin.from("reports")
    .select("id,user_id,status,title").eq("id", req.params.id).maybeSingle();
  if (oldError) throw oldError;
  if (!old) throw httpError("Report not found.", 404);

  const { data, error } = await supabaseAdmin.from("reports").update({
    status, updated_at: new Date().toISOString()
  }).eq("id", req.params.id).select("*").single();
  if (error) throw error;

  await supabaseAdmin.from("report_updates").insert({
    report_id: old.id, actor_id: req.user.id, old_status: old.status, new_status: status, note: note || null
  });
  await supabaseAdmin.from("notifications").insert({
    user_id: old.user_id, report_id: old.id,
    message: `Your report "${old.title}" is now ${status.replaceAll("_", " ")}.`
  });
  sendSuccess(res, { report: data });
});

export const setUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!["citizen", "admin"].includes(role)) throw httpError("Role must be citizen or admin.");
  const { data, error } = await supabaseAdmin.from("profiles").update({ role })
    .eq("id", req.params.userId).select("id,full_name,role").single();
  if (error) throw error;
  sendSuccess(res, { profile: data });
});
