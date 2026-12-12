import { asyncHandler, sendSuccess, httpError } from "../utils/http.js";
import { registerUser, loginUser, logoutUser } from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body || {};
  if (!fullName?.trim() || !email?.trim() || !password) {
    throw httpError("fullName, email and password are required.");
  }
  if (password.length < 8) throw httpError("Password must be at least 8 characters.");
  const result = await registerUser({ fullName: fullName.trim(), email: email.trim().toLowerCase(), password });
  sendSuccess(res, result, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw httpError("Email and password are required.");
  sendSuccess(res, await loginUser({ email: email.trim().toLowerCase(), password }));
});

export const me = asyncHandler(async (req, res) => sendSuccess(res, { user: req.user }));

export const logout = asyncHandler(async (req, res) => {
  const token = req.headers.authorization.slice(7);
  await logoutUser(token);
  sendSuccess(res, { message: "Logged out successfully." });
});
