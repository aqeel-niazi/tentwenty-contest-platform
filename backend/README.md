# TenTwenty CONTEST PLATFORM — API (Laravel)

REST API for the Contest Participation System.

## Setup

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```

Default database: SQLite (`database/database.sqlite`).

To use MySQL/PostgreSQL, update `.env` `DB_*` settings and run migrations.

### Environment Variables

| Variable | Description |
|----------|-------------|
| `APP_URL` | Backend URL (default `http://localhost:8000`) |
| `FRONTEND_URL` | React app URL for CORS (default `http://localhost:5173`) |
| `MAIL_*` | Optional SMTP/Mailtrap settings (overridable in admin notification settings) |
| `QUEUE_CONNECTION` | `database` (required for contest auto-close and notification jobs) |

## Authentication

Uses **Laravel Sanctum** token authentication.

1. `POST /api/auth/register` or `POST /api/auth/login`
2. Include header: `Authorization: Bearer {token}`

`GET /api/auth/me` returns the user and their **permissions** array (for admin accounts).

### Rate Limits

- Auth routes: **10 requests/minute** per IP
- API routes: **60 requests/minute** per user ID (if authenticated) or IP
- Exceeded limits return **HTTP 429** with `Retry-After` header

## API Endpoints

### Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | No | Register new user |
| POST | `/auth/login` | No | Login and receive token |
| POST | `/auth/logout` | Yes | Revoke current token |
| GET | `/auth/me` | Yes | User profile + permissions |

**Register body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password",
  "password_confirmation": "password",
  "role": "normal"
}
```

### Contests (Public / Optional Auth)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/contests` | Optional | List visible contests (`?shuffle=1` for weighted random order) |
| GET | `/contests/{id}` | Optional | Contest details |
| GET | `/contests/{id}/leaderboard` | Optional | Leaderboard (ranked by correct answers, then fastest time) |

Guests and authenticated users can view contests. VIP-only contests are hidden from normal users in listings.

### Participation (Authenticated)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/contests/{id}/join` | Join a contest |
| GET | `/contests/{id}/questions` | Get questions (in-progress only; includes `started_at` for timer) |
| POST | `/contests/{id}/submit` | Submit all answers |

**Submit body:**
```json
{
  "answers": [
    { "question_id": 1, "option_ids": [2] },
    { "question_id": 2, "option_ids": [5, 7, 8] },
    { "question_id": 3, "option_ids": [9] }
  ]
}
```

### User History (Authenticated)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/user/stats` | Joined / won / lost / pending contest counts |
| GET | `/user/history` | Completed participations with `outcome` (won/lost/pending), rank context |
| GET | `/user/in-progress` | Contests joined but not submitted |
| GET | `/user/prizes` | Prizes won |

### Notifications (Authenticated)

In-app notifications (email optional via admin settings).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/notifications` | Paginated notifications + `meta.unread_count` |
| POST | `/notifications/{id}/read` | Mark one notification read |
| POST | `/notifications/read-all` | Mark all notifications read |

**Notification types:** `contest_created`, `contest_starting_soon`, `contest_ended`, `contest_started_admin`, `contest_ended_admin`, `mail_config_missing`

### Admin Panel API (Admin role + permissions)

Admin UI: `http://localhost:5173/admin` (login as `admin@contest.test`)

**Super admin** (`is_super_admin: true`) bypasses all permission checks and can create admin users.

**Permissions:** `view_admin`, `manage_contests`, `manage_questions`, `manage_prizes`, `manage_users`, `manage_settings`, `manage_roles`

| Method | Endpoint | Permission | Description |
|--------|----------|------------|-------------|
| GET | `/admin/permissions/me` | view_admin | Current user's admin permissions |
| GET | `/admin/dashboard` | view_admin | Platform stats + mail config alarm fields |
| GET | `/admin/settings` | manage_settings | Notification & email settings |
| PUT | `/admin/settings` | manage_settings | Update notification & SMTP/Mailtrap settings |
| GET | `/admin/contests` | manage_contests | List all contests |
| POST | `/admin/contests` | manage_contests | Create contest (queues close + notification schedules) |
| GET | `/admin/contests/{id}` | manage_contests | Contest detail |
| PUT | `/admin/contests/{id}` | manage_contests | Update contest (reschedules close/notifications) |
| POST | `/admin/contests/{id}/close` | manage_contests | Manually close contest now |
| DELETE | `/admin/contests/{id}` | manage_contests | Delete contest |
| GET | `/admin/contests/{id}/questions` | manage_questions | List questions |
| POST | `/admin/contests/{id}/questions` | manage_questions | Add question |
| PUT | `/admin/contests/{id}/questions/{q}` | manage_questions | Update question |
| DELETE | `/admin/contests/{id}/questions/{q}` | manage_questions | Delete question |
| POST | `/admin/contests/{id}/questions/reorder` | manage_questions | Reorder questions |
| GET | `/admin/prizes` | manage_prizes | List awarded prizes |
| POST | `/admin/prizes` | manage_prizes | Manually award prize |
| PUT | `/admin/prizes/{id}` | manage_prizes | Edit prize details |
| DELETE | `/admin/prizes/{id}` | manage_prizes | Revoke prize |
| POST | `/admin/contests/{id}/prizes/recalculate` | manage_prizes | Auto-award top-ranked participant |
| GET | `/admin/users` | manage_users | List users (`?role=`, `?search=`) |
| POST | `/admin/users` | super_admin | Create user (admin/normal/vip) |
| PUT | `/admin/users/{id}` | manage_users | Update role & per-user admin permissions |
| GET | `/admin/roles` | super_admin | Role descriptions (read-only reference) |
| PUT | `/admin/roles/admin/permissions` | super_admin | Update default admin role permissions (legacy) |

**Create user body (super admin):**
```json
{
  "name": "Staff Admin",
  "email": "staff@contest.test",
  "password": "password",
  "password_confirmation": "password",
  "role": "admin",
  "permissions": ["view_admin", "manage_contests"]
}
```

For `role: "normal"` or `"vip"`, omit `permissions`.

**Notification settings body:**
```json
{
  "system_notifications_enabled": true,
  "email_notifications_enabled": false,
  "mail_mailer": "smtp",
  "mail_host": "sandbox.smtp.mailtrap.io",
  "mail_port": 2525,
  "mail_username": "your-user",
  "mail_password": "your-pass",
  "mail_encryption": "tls",
  "mail_from_address": "hello@contest.test",
  "mail_from_name": "TenTwenty Contest Platform"
}
```

If email is disabled or credentials are missing, contest flows continue; admins receive in-app `mail_config_missing` alerts.

**Contest display:** Set `is_featured` to pin contests. Use `display_weight` (1–100) for weighted random ordering on the public list (`GET /contests?shuffle=1`).

## Contest auto-close (queue + scheduler)

Contests are **closed by a database queue job** scheduled for `ends_at`, not only by checking the clock on each API request.

### How it works

1. When a contest is **created or updated**, `ContestCloseSchedulerService`:
   - Inserts a row in `contest_close_schedules` with `execute_at = ends_at`
   - Dispatches `CloseContestJob` to the **`contest-close`** database queue with `delay(ends_at)`
2. The **scheduler** (every minute) runs:
   - `contests:dispatch-due-closes` — safety net for any missed schedules
   - `contests:dispatch-due-notifications` — safety net for notification schedules
   - `queue:work database --queue=contest-close,notifications` — processes due jobs
3. When the close job runs, it:
   - Sets `is_active = false` and `closed_at = now()`
   - Awards the prize to the top-ranked participant (correct answers → fastest time)
   - Sends end-of-contest notifications to participants and admins

Manual close: `POST /admin/contests/{id}/close` runs the same close flow immediately.

## Notification scheduler

On contest create/update, `ContestNotificationSchedulerService` schedules:

| Kind | When | Recipients |
|------|------|------------|
| (immediate) | Contest created | Eligible users by access level |
| `start_reminder` | 5 min before `starts_at` | Contest participants |
| `start_admin` | 5 min before `starts_at` | All admins |
| (on close) | Contest ends | Participants (rank/outcome) + admins |

Requires `php artisan schedule:work` (same as contest close).

## Database Schema

- `users` — name, email, password, role (`admin`, `vip`, `normal`), `is_super_admin`
- `permissions`, `role_permissions`, `user_permissions` — admin access control (per-user permissions preferred)
- `platform_settings` — system/email notification toggles and optional SMTP overrides
- `notifications` — in-app user notifications
- `contest_notification_schedules` — scheduled notification jobs
- `contests` — details, access level, schedule, prize, `closed_at`, `is_featured`, `display_weight`
- `contest_close_schedules` — scheduled close jobs per contest
- `jobs` — database queue (`contest-close`, `notifications`)
- `questions` / `question_options` — contest questions
- `contest_participations` — score, `correct_answers_count`, `duration_seconds`, status
- `user_answers` — selected options per question
- `prizes` — one prize per contest for top-ranked submission

## Scoring & ranking

- Each question has a point value; all questions required on submit
- Leaderboard / winner ranking: **most correct answers first**, then **fastest completion time**
- Participation history includes `outcome`: `won`, `lost`, or `pending` (awaiting results)

## Seeded Data

After `php artisan db:seed`:

- 3 users (`admin@contest.test` super admin, vip, normal) — password: `password`
- 2 contests (1 normal, 1 VIP) each with 3 questions

## Error Handling

API returns JSON errors with appropriate HTTP status codes:

- `401` — Unauthenticated
- `403` — Forbidden (missing permission or role)
- `404` — Resource not found / not visible to role
- `422` — Validation errors
- `429` — Rate limit exceeded

## Postman

Import `../postman/Contest-System-API.postman_collection.json`. Set `base_url` to `http://localhost:8000/api`.
