# NagarDrishty AI (নগরদৃষ্টি AI)

AI-assisted civic issue reporting and community action platform, built for the TechArenaX Vibe Coding Challenge.
Citizens report problems (potholes, garbage, waterlogging, drainage, streetlights, unsafe places), get AI analysis,
verify each other's reports, and track resolution. Admins manage report status and see analytics.

```
NagarDrishty-AI/
├── backend/    Express API (Node.js, Supabase, Groq AI)      -> http://localhost:5000
├── frontend/   React + Vite app (plain CSS, Leaflet map)      -> http://localhost:5173
├── database/   schema.sql for Supabase
└── docs/       API_CONTRACT.md, INTEGRATION.md (changes, bugs, test report)
```

## 1. Requirements
- Node.js LTS (18+) and npm
- A Supabase project (free tier is fine)
- A Groq API key and a Groq model your account can use

## 2. Supabase setup (one time)
1. Supabase Dashboard -> **SQL Editor** -> paste and run `database/schema.sql`.
2. **Storage** -> create a bucket named exactly `civic-reports` and set it to **Public**.
3. (Optional, for quick testing) **Authentication -> Providers -> Email** -> turn off "Confirm email".
   If it stays on, signup will ask the user to confirm their email before logging in.

## 3. Backend setup
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `backend/.env` and fill in: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`.
(For image analysis the Groq model must support vision.) Then:
```bash
npm run dev
```
Check: http://localhost:5000/api/health should return `{"success":true,...}`.

## 4. Frontend setup
```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```
Open http://localhost:5173. `VITE_API_URL` in `frontend/.env` must point to the backend (default `http://localhost:5000/api`).

## 5. Run everything (from the project root)
```bash
npm run install:all
# terminal 1
npm run dev:backend
# terminal 2
npm run dev:frontend
```

## 6. Create the first admin
Public signup always creates **citizen** accounts. To make an admin:
1. Sign up in the app.
2. Supabase Dashboard -> Authentication -> Users -> copy your user's UUID.
3. SQL Editor:
```sql
update public.profiles set role = 'admin' where id = 'PASTE_USER_UUID_HERE';
```
4. Log out and log in again. An **Admin** link appears in the navbar.

## 7. What the app does
| Area | Pages |
|---|---|
| Public | Landing (live stats), Login, Sign up |
| Citizen | Dashboard (my reports + notifications), New report (photo, map pin, AI preview), Report details (AI result, priority), Community reports (verify), Issue map |
| Admin | `/admin` - reports sorted by priority, status updates with notes, analytics |

## 8. Added civic intelligence features

- **Smart Civic Hotspot Intelligence:** the Issue Map groups open, geolocated reports within a 500 m radius, highlights multi-report clusters, and summarizes the most common category and high/critical issue count. It uses the latest 100 reports returned by the existing API; it is a proximity heuristic, not an official ward boundary or an AI risk prediction.
- **Transparent Resolution Timeline:** the report detail page shows the initial submission and chronological status updates, including admin notes. It reads the existing `report_updates` table; no new table or destructive migration is required.

These features use existing report coordinates and status-history data. The timeline depends on the supplied `database/schema.sql` having been applied.

## 9. Security notes
- `SUPABASE_SERVICE_ROLE_KEY` and `GROQ_API_KEY` live **only** in `backend/.env` (ignored by Git). The frontend only knows the API URL.
- Never commit `.env` files. Commit only `.env.example`.
- If a real `.env` was ever shared (zip, chat, GitHub), rotate those keys in Supabase and Groq.
- AI output is a suggestion for human review, not an official decision.

## 10. Known limitations
See `docs/INTEGRATION.md` (section "Known limitations"), including: no token-refresh endpoint (users log in again when the token expires), and live Supabase/Groq behaviour still needs your manual test pass.
