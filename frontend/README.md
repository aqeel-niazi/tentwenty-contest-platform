# TenTwenty CONTEST PLATFORM — Frontend

Standalone React SPA for the Contest Participation System.

## Setup

```bash
npm install
npm run dev
```

Set `VITE_API_URL` in `.env` (default: `http://localhost:8000/api`).

Ensure the Laravel backend is running on port 8000.

## Scripts

- `npm run dev` — development server (port 5173)
- `npm run build` — production build
- `npm run preview` — preview production build

## Pages

- `/` — Contest list (guests can browse)
- `/login`, `/register` — Authentication
- `/contests/:id` — Contest details and leaderboard
- `/contests/:id/play` — Answer questions (auth required)
- `/in-progress` — In-progress contests
- `/history` — Completed contests
- `/prizes` — Prizes won
