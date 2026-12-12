# NagarDrishty AI — API Contract

Base URL (local): `http://localhost:5000/api`
Protected endpoints require `Authorization: Bearer <access_token>`.
JSON response format: `{ "success": true, "data": ... }`.

## Authentication
- `POST /auth/register` body: `{ "fullName": "Name", "email": "user@example.com", "password": "minimum8chars" }`
- `POST /auth/login` body: `{ "email": "user@example.com", "password": "..." }`
- `GET /auth/me` protected
- `POST /auth/logout` protected

The frontend should store the returned `session.access_token` safely and send it as a Bearer token on protected API requests. Supabase email confirmation settings may mean registration returns no session until the email is confirmed.

## Public
- `GET /stats` public; aggregate counts only: `{ total, resolved, inProgress, citizens }` (added during integration for the landing page).

## Reports
- `GET /reports` protected; optional query: `category`, `status`, `limit`, `offset`
- `GET /reports/mine` protected
- `POST /reports` protected multipart/form-data:
  - `title`, `description`, `category` (required)
  - `locationName`, `latitude`, `longitude` (optional)
  - `image` (optional JPEG/PNG/WEBP, max 5 MB)
- `GET /reports/:id` protected (owner or admin; others get 403); includes chronological status history in `updates`
- `POST /reports/:id/verify` protected body: `{ "confirmation": true }`
- `GET /reports/notifications` protected
- `PATCH /reports/notifications/:id/read` protected
- `PATCH /reports/:id/status` admin only body: `{ "status": "under_review", "adminNote": "..." }`

List/detail/mine responses include two extra fields added during integration (existing fields unchanged):
`verification: { confirmed, disputed, mine }` and `priority: { score, level, factors }`.
`GET /reports/:id` additionally returns `updates: [{ id, old_status, new_status, note, created_at }]`
from the existing `report_updates` table. The frontend uses this for the report resolution timeline.
`POST /reports` returns `{ report, potentialDuplicates }`.

## AI
- `POST /ai/analyze` protected multipart/form-data:
  - `title`, `description` (one or both optional if image supplied)
  - `image` optional (JPEG/PNG/WEBP, max 5 MB)
- `POST /ai/reports/:id/analyze` protected; report owner or admin

AI result includes category, severity, summary, recommendedAction, safetyConcern, confidence and reasoning. AI results are suggestions and require human review.

## Admin
- `GET /admin/reports` admin only; returns reports sorted by calculated priority.
- `PATCH /admin/reports/:id/status` admin only body: `{ "status": "in_progress", "note": "..." }`
- `PATCH /admin/users/:userId/role` admin only body: `{ "role": "admin" }` (restrict this operation to trusted administrators).

## Analytics
- `GET /analytics` admin only; overview, byCategory, byStatus, bySeverity.

## Report categories
`Road Damage`, `Waste Management`, `Streetlight`, `Waterlogging`, `Drainage`, `Public Safety`, `Footpath & Accessibility`, `Other`

## Status values
`submitted`, `under_review`, `in_progress`, `resolved`, `rejected`

## Response shapes the frontend relies on
- Login/register: `{ success, data: { user, session: { access_token, ... } } }` (`session` is `null` when email confirmation is required).
- `GET /auth/me`: `{ data: { user: { id, email, profile: { full_name, role } } } }` (role comes from here, not from login).
- Errors: `{ success: false, message }` with HTTP 400/401/403/404/413/5xx.
