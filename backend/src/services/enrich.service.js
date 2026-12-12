import { supabaseAdmin } from "../config/supabase.js";
import { calculatePriority } from "./priority.service.js";

// Adds community verification counts and calculated priority to reports.
// This only ADDS fields (`verification`, `priority`); existing fields are untouched.
export async function attachCommunityData(reports, userId) {
  if (!reports?.length) return reports || [];
  const ids = reports.map((report) => report.id);
  const { data, error } = await supabaseAdmin.from("verifications")
    .select("report_id,user_id,confirmation").in("report_id", ids);
  if (error) throw error;

  const summary = new Map();
  for (const row of data || []) {
    const entry = summary.get(row.report_id) || { confirmed: 0, disputed: 0, mine: null };
    if (row.confirmation) entry.confirmed += 1; else entry.disputed += 1;
    if (row.user_id === userId) entry.mine = row.confirmation;
    summary.set(row.report_id, entry);
  }
  return reports.map((report) => {
    const verification = summary.get(report.id) || { confirmed: 0, disputed: 0, mine: null };
    return { ...report, verification, priority: calculatePriority(report, verification.confirmed) };
  });
}
