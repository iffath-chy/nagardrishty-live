import { supabaseAdmin } from "../config/supabase.js";
import { asyncHandler, sendSuccess } from "../utils/http.js";

export const getAnalytics = asyncHandler(async (_req, res) => {
  const { data: reports, error } = await supabaseAdmin.from("reports")
    .select("id,category,status,severity,created_at");
  if (error) throw error;

  const countBy = (key) => (reports || []).reduce((acc, row) => {
    const value = row[key] || "Uncategorized";
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
  const total = reports.length;
  const resolved = reports.filter((r) => r.status === "resolved").length;
  const open = reports.filter((r) => !["resolved", "rejected"].includes(r.status)).length;
  const { count: usersCount, error: usersError } = await supabaseAdmin.from("profiles")
    .select("*", { count: "exact", head: true });
  if (usersError) throw usersError;

  sendSuccess(res, {
    overview: { totalReports: total, openReports: open, resolvedReports: resolved, registeredUsers: usersCount || 0 },
    byCategory: countBy("category"),
    byStatus: countBy("status"),
    bySeverity: countBy("severity")
  });
});
