import { supabaseAuth, supabaseAdmin } from "../config/supabase.js";
import { httpError } from "../utils/http.js";

export async function registerUser({ fullName, email, password }) {
  const { data, error } = await supabaseAuth.auth.signUp({
    email, password,
    options: { data: { full_name: fullName } }
  });
  if (error) throw httpError(error.message, 400);

  if (data.user) {
    const { error: profileError } = await supabaseAdmin.from("profiles").upsert({
      id: data.user.id, full_name: fullName, role: "citizen"
    });
    if (profileError) throw profileError;
  }
  return {
    user: data.user ? { id: data.user.id, email: data.user.email, fullName } : null,
    session: data.session
  };
}

export async function loginUser({ email, password }) {
  const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });
  if (error) throw httpError(error.message, 401);
  return {
    user: { id: data.user.id, email: data.user.email },
    session: data.session
  };
}

export async function logoutUser(token) {
  const { error } = await supabaseAdmin.auth.admin.signOut(token, "global");
  if (error) throw error;
}
