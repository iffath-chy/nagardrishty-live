import { supabaseAdmin } from "../config/supabase.js";
import { httpError } from "../utils/http.js";

export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw httpError("Authentication token is required.", 401);

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) throw httpError("Invalid or expired authentication token.", 401);

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles").select("id, full_name, role, created_at")
      .eq("id", data.user.id).maybeSingle();

    if (profileError) throw profileError;
    req.user = { id: data.user.id, email: data.user.email, profile };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, _res, next) {
  if (req.user?.profile?.role !== "admin") {
    return next(httpError("Admin access is required.", 403));
  }
  next();
}
