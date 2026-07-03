# TenTwenty CONTEST PLATFORM

A full-stack **contest participation platform** for TenTwenty. The project uses a **separate Laravel API backend** and a **standalone React frontend** (not embedded in Laravel).

## Project Structure

```
assessments/
├── backend/     # Laravel 13 REST API
├── frontend/    # React + TypeScript + Vite SPA
├── postman/     # Postman collection
└── README.md
```

## Features

- **User roles**: Admin (with per-user permissions + super admin), VIP, Normal, Guest
- **Admin panel** at `/admin` with role-based permissions
- **Notifications**: In-app + optional email (Mailtrap/SMTP) for contest events
- **Contest access levels**: VIP contests and Normal contests
- **Question types**: Single-select, Multi-select, True/False
- **Scoring**: Correct answers add points; ranking by correct count then fastest time
- **Leaderboard** per contest with prize awarded to top-ranked participant
- **User history**: Stats, completed contests (won/lost/pending), in-progress, prizes won
- **Manual contest close** and **auto-close** via database queue + scheduler
- **Authenticated APIs** via Laravel Sanctum (Bearer tokens)
- **Rate limiting** on auth (10/min per IP) and API (60/min per user or IP)

## Quick Start

### Prerequisites

- PHP 8.2+
- Composer
- Node.js 18+
- SQLite (default) or MySQL/PostgreSQL

### Backend Setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```

**Terminal 3 — scheduler (required for auto-close + notifications):**

```bash
cd backend
php artisan schedule:work
```

Processes contest close jobs and notification schedules every minute.

API base URL: `http://localhost:8000/api`

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # if needed
npm run dev
```

Frontend URL: `http://localhost:5173`

## Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| admin@contest.test | password | Super Admin |
| vip@contest.test | password | VIP |
| user@contest.test | password | Normal |

## API Documentation

See [backend/README.md](backend/README.md) for full endpoint documentation.

## Postman Collection

Import `postman/Contest-System-API.postman_collection.json` into Postman.

- Set `base_url` to `http://localhost:8000/api`
- Run **Login (Admin)** to auto-save the `token` variable
- Collection includes Auth, Contests, Participation, User History, Notifications, and full Admin API

## Database

Migrations are in `backend/database/migrations/`. Run:

```bash
cd backend && php artisan migrate:fresh --seed
```

## Role Access Summary

| Role | View Contests | Participate Normal | Participate VIP |
|------|---------------|--------------------|-----------------|
| Guest | Yes (public list) | No | No |
| Normal | Yes | Yes | No |
| VIP | Yes | Yes | Yes |
| Admin | Yes | Yes | Yes |

## License

Assessment project for interview purposes.
