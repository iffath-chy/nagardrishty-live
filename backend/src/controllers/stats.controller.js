import { supabaseAdmin } from "../config/supabase.js";
import { asyncHandler, sendSuccess } from "../utils/http.js";

// Public, aggregate-only numbers for the landing page. No personal data is returned.
async function count(query) {
  const { count: value, error } = await query;
  if (error) throw error;
  return value || 0;
}

export const getPublicStats = asyncHandler(async (_req, res) => {
  const reports = () => supabaseAdmin.from("reports").select("id", { count: "exact", head: true });
  const [total, resolved, inProgress, citizens] = await Promise.all([
    count(reports()),
    count(reports().eq("status", "resolved")),
    count(reports().eq("status", "in_progress")),
    count(supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }))
  ]);
  sendSuccess(res, { total, resolved, inProgress, citizens });
});
