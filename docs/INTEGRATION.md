# NagarDrishty AI — Integration Report

Originals were not modified: the integrated project was assembled in a new folder from the two uploaded zips
(`NagarDrishty-AI-Member2-Backend.zip`, `nagardrishty-web.zip`), which remain your untouched backups.

## 1. What was found (Phase 1)
**Frontend (Member 1)** — React 19 + Vite, plain CSS (the brief mentions Tailwind, but none is used; none was added).
Existing: Landing, Login, Register, an empty-state Dashboard, Navbar, Footer, ProtectedRoute, AuthContext.
`/report/new` and `/map` were "coming soon" placeholders; no admin pages existed. `api.js` ran in mock mode (`USE_MOCK = true`).

**Backend (Member 2)** — Express 5, Supabase (Auth, Postgres, Storage), Groq. All endpoints in `API_CONTRACT.md` exist and were kept.

## 2. Mismatches found and fixed
| # | Problem | Fix |
|---|---|---|
| 1 | Frontend imported `react-router-dom` and `leaflet` but neither was in `package.json` (build failed) | Added both dependencies |
| 2 | Register sent `name`; backend requires `fullName` | `api.js` maps `name` -> `fullName` |
| 3 | Frontend expected `{ token, user }`; backend returns `{ data: { user, session.access_token } }` and puts role/name in `/auth/me` | AuthContext stores `access_token`, then loads profile + role from `/auth/me` |
| 4 | Frontend forced `Content-Type: application/json` (breaks image upload) | JSON only for JSON bodies; `FormData` left to the browser (multipart) |
| 5 | Frontend allowed 6-char passwords; backend requires 8 | Register form now requires 8 |
| 6 | StatusBadge knew 3 statuses (`reported`…); backend has 5 (`submitted`, `under_review`, `in_progress`, `resolved`, `rejected`) | Badge supports all 5 |
| 7 | Landing called `GET /stats`, which did not exist | Added small public, aggregate-only `GET /api/stats` |
| 8 | Backend `.env.example` and README listed **Gemini** keys, but the code uses **Groq** (`GROQ_API_KEY`, `GROQ_MODEL`) — following the docs would break AI | `.env.example` rewritten for Groq |
| 9 | Both the original backend ZIP and Claude integrated ZIP contained populated `backend/.env` files | The final deliverable excludes all real `.env` files and includes placeholders only. Rotate Supabase/Groq credentials if either archive was shared outside a trusted environment |
| 10 | Supabase may require email confirmation, so register returns no session | Register shows a "Check your email" screen instead of failing |
| 11 | `GET /reports/:id` returns 403 for non-owners (non-admin), while the list shows everyone's reports | Kept backend rule; UI only links to details for owner/admin; community page verifies from the list |
| 12 | Page title was `nagardrishty-web` | Now `NagarDrishty AI` |

## 3. Files
**New (frontend):** `src/utils/constants.js`, `src/utils/ai.js`, `src/components/{AiResult,DuplicateWarning,ReportCard,IssueMap,LocationPicker,VerifyButtons,ReportTimeline}.jsx`,
`src/pages/{ReportForm,ReportDetail,Reports,MapPage,Admin}.jsx`, `src/utils/hotspots.js`, `.env.example`
**Modified (frontend):** `package.json`, `index.html`, `.gitignore`, `src/api/api.js` (mock removed, real API), `src/context/AuthContext.jsx`,
`src/components/{ProtectedRoute,StatusBadge,Navbar}.jsx`, `src/App.jsx`, `src/pages/{Dashboard,Register}.jsx`, `src/index.css` (styles appended; existing rules untouched), `src/pages/MapPage.jsx` (hotspot intelligence)
**New (backend):** `src/services/enrich.service.js`, `src/controllers/stats.controller.js`, `src/routes/stats.routes.js`
**Modified (backend):** `.env.example`, `src/app.js` (registers `/api/stats`), `src/controllers/report.controller.js` (adds `verification` + `priority` fields and detail status history; nothing removed)
**New (root):** `README.md`, `package.json` (scripts only), `.gitignore`, `docs/INTEGRATION.md`; `docs/API_CONTRACT.md` updated.
**Not changed:** auth, AI, duplicate, priority, admin, analytics logic; database schema. No new dependencies or database migration were added for the two new features.

## 4. Testing report
Legend: **Passed** = executed in this environment. **Passed (mocked)** = earlier integration-report checks against mocked/backend-shaped responses, not a live service; they were not all rerun in this session. **Not Tested** = requires live Supabase/Groq credentials or a real browser.

| Feature | Result |
|---|---|
| Backend starts, `GET /`, `GET /api/health` | Passed (dummy env) |
| Protected routes return 401 without/with bad token (reports, mine, notifications, admin, analytics, ai) | Passed |
| Backend input validation (login/register) | Passed |
| CORS allows `http://localhost:5173` incl. `Authorization` header | Passed |
| Frontend ESLint (`eslint src`) | Passed |
| Frontend production build (`vite build`) | **Not verified** (bundled Rolldown native binding is missing; dependency reinstall timed out) |
| Landing stats read from `/stats` (no mock numbers) | Passed (mocked) |
| Signup request format (`fullName`), 8-char rule, email-confirmation screen | Passed (mocked) |
| Login, token stored, profile/role loaded, auth persistence on reload, logout | Passed (mocked) |
| Protected routes; citizen blocked from `/admin` in UI | Passed (mocked) |
| Expired/invalid token (401) clears session | Passed (mocked) |
| Report form: multipart fields + image, client image checks | Passed (mocked) |
| Duplicate warning and AI result display | Passed (mocked) |
| Notifications list + mark read | Passed (mocked) |
| Admin status update (PATCH) and analytics screen | Passed (mocked) |
| Backend JavaScript syntax (`node --check` on all backend JS files) | Passed |
| Backend startup + `GET /api/health` with dummy environment values | Passed |
| Frontend JSX/JS syntax parse (Babel parser on all `src` files) | Passed |
| New report timeline API/UI | Code + syntax checked; **Not Tested** against live Supabase data |
| New hotspot clustering logic | Passed (unit test with nearby, resolved and distant sample reports) |
| New hotspot map overlay/UI | Syntax checked; **Not Tested** in a real browser |
| Real Supabase signup/login | **Not Tested** |
| Real image upload to Storage bucket `civic-reports` | **Not Tested** |
| Real Groq analysis (text and image), duplicate scoring, priority | **Not Tested** |
| Community verification (UI built; no automated test) | **Not Tested** |
| Admin-only APIs rejecting a real citizen token (403) | **Not Tested** (code reviewed: `requireAdmin`) |
| Map markers in a real browser; browser console errors | **Not Tested** |
| `GET /api/stats` with a real database | **Not Tested** (returns 500 cleanly if DB is unreachable; landing then shows "–") |

### Manual test checklist (about 15 minutes, with your `.env` filled in)
1. Sign up, log in, refresh the page (still logged in), log out.
2. New report with photo + map pin -> opens report page with AI result.
3. Create a second similar report -> duplicate warning appears.
4. Log in as a second user -> Community -> confirm the first report -> counts change.
5. Make yourself admin (README step 6) -> `/admin` -> change status -> log in as reporter -> notification appears.
6. Admin -> Analytics tab shows numbers. Map shows coloured markers.

## 5. Additional features added

1. **Smart Civic Hotspot Intelligence** — `frontend/src/pages/MapPage.jsx` calculates proximity clusters from the latest 100 reports with coordinates and an open status. `IssueMap.jsx` overlays translucent blue circles; the map also displays cluster summaries and high/critical counts. A cluster is a simple 500 m proximity heuristic and should not be presented as a formal risk score.
2. **Transparent Resolution Timeline** — `backend/src/controllers/report.controller.js` reads chronological status events from the existing `report_updates` table and returns them as `updates` from `GET /api/reports/:id`. `frontend/src/components/ReportTimeline.jsx` renders the initial submission plus subsequent status changes and admin notes.

## 6. Known limitations
- No token-refresh endpoint exists in the backend: when the Supabase access token expires the user is logged out and must log in again.
- `POST /ai/reports/:id/analyze` (backend behaviour, unchanged) overwrites the report's category with the AI's category. The form says so next to the "run AI after submit" checkbox.
- Duplicate results from creation are shown once (after submit); reloading the report page does not recompute them unless you re-run AI.
- `config/groq.js` has a built-in default model name I could not verify; always set `GROQ_MODEL` in `.env`.
- Unused leftovers kept to avoid deleting teammate work: `backend/src/config/gemini.js` and the `@google/genai` dependency.
- Not production-ready (see backend README): add rate limiting, audit logs, automated tests, monitoring.
