// ------------------------------------------------------------
// NagarDrishty AI — API client for the Express backend.
// The backend URL comes from VITE_API_URL (see .env.example).
// Backend responses look like { success: true, data: ... }.
// ------------------------------------------------------------
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

export const TOKEN_KEY = 'nd_token';
export const USER_KEY = 'nd_user';
export const UNAUTHORIZED_EVENT = 'nd:unauthorized';

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, formData, auth = true, token } = {}) {
  const authToken = token ?? localStorage.getItem(TOKEN_KEY);
  const headers = {};
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  let payload;
  if (formData) {
    payload = formData; // browser sets multipart boundary itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError('Cannot reach the server. Please check that the backend is running.');
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth && authToken) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(json.message || 'Something went wrong. Please try again.', res.status);
  }
  return json.data ?? json;
}

function query(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

// ---------------- AUTH ----------------
// Backend expects { fullName, email, password } (password min 8 chars).
export const registerUser = ({ name, email, password }) =>
  request('/auth/register', { method: 'POST', auth: false, body: { fullName: name, email, password } });

export const loginUser = ({ email, password }) =>
  request('/auth/login', { method: 'POST', auth: false, body: { email, password } });

export const getMe = (token) => request('/auth/me', { token });
export const logoutApi = (token) => request('/auth/logout', { method: 'POST', token });

// ---------------- PUBLIC STATS ----------------
export const getStats = () => request('/stats', { auth: false });

// ---------------- REPORTS ----------------
export const listReports = (params) => request(`/reports${query(params)}`);
export const getMyReports = () => request('/reports/mine');
export const getReport = (id) => request(`/reports/${id}`);
export const createReport = (formData) => request('/reports', { method: 'POST', formData });
export const verifyReport = (id, confirmation) =>
  request(`/reports/${id}/verify`, { method: 'POST', body: { confirmation } });

// ---------------- NOTIFICATIONS ----------------
export const getNotifications = () => request('/reports/notifications');
export const markNotificationRead = (id) => request(`/reports/notifications/${id}/read`, { method: 'PATCH' });

// ---------------- AI ----------------
export const analyzeDraft = (formData) => request('/ai/analyze', { method: 'POST', formData });
export const analyzeSavedReport = (id) => request(`/ai/reports/${id}/analyze`, { method: 'POST' });

// ---------------- ADMIN ----------------
export const adminListReports = () => request('/admin/reports');
export const adminUpdateStatus = (id, status, note) =>
  request(`/admin/reports/${id}/status`, { method: 'PATCH', body: { status, note: note || undefined } });
export const getAnalytics = () => request('/analytics');
