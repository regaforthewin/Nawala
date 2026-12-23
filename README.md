# Nawala

Nawala is an AI-assisted web-based travel listing and itinerary platform built for GDGoC IPB.

## Monorepo Structure
- `/frontend` — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons
- `/backend` — Node.js 22, Express (ES Modules), PostgreSQL, Zod
- `AGENTS.md` — Engineering conventions and AI agent guardrails
- `HANDOFF.md` — Session-state and token-handoff tracker
- `API_CONTRACT.md` — Shared REST API specification

---

## Local Development Setup

### 1. Backend (`/backend`)
```bash
cd backend
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```
Runs on `http://localhost:5000` by default (`GET /api/health`).

No database server is needed locally: the default `DATABASE_URL` runs PostgreSQL in-process and stores data in `backend/.data`. Stop the backend before running a `db:` command. To use a real server, set `DATABASE_URL` to a `postgres://` URL.

Run the tests with `npm test`.

### 2. Frontend (`/frontend`)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Runs on `http://localhost:3000` by default and connects to `NEXT_PUBLIC_API_URL`.

AI trip planning needs `GEMINI_API_KEY` in `backend/.env`, from [Google AI Studio](https://aistudio.google.com/apikey). Everything else works without it.

### 3. Tests
| Command | Where | What it covers |
|---|---|---|
| `npm test` | `backend` | API, with an in-process database and a fake Gemini. Set `TEST_DATABASE_URL` to use a PostgreSQL server. |
| `npm test` | `frontend` | Helper functions |
| `npm run test:e2e` | `frontend` | The whole app in a browser. Run `npx playwright install --only-shell chromium` once and `npm run build` first, and stop any dev servers. |

---

## Deployment
The app needs three things: a PostgreSQL 14+ database, a host for the backend, and a host for the frontend. Both apps need Node.js 22 or later.

1. **Backend** (`/backend`): install with `npm ci --omit=dev`, run `npm run db:migrate` on every deploy, and start with `npm start`. Run `npm run db:seed` once, and again whenever the listings change.

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | `postgres://…` (add `?sslmode=verify-full` if your provider supports it). Do not use `pglite:` in production. |
   | `FRONTEND_URL` | The exact frontend origin, such as `https://nawala.example`, with no trailing slash |
   | `PORT` | Usually set by the host |
   | `TRUST_PROXY` | The number of proxies in front of the backend, usually `1`. If it is wrong, rate limits treat all visitors as one, or can be bypassed. |
   | `GEMINI_API_KEY` | Keep it secret, and only on the backend |
   | `GEMINI_MODEL`, `AI_DAILY_LIMIT` | Optional; the defaults are `gemini-3.5-flash-lite` and `100` |

2. **Frontend** (`/frontend`): set `NEXT_PUBLIC_API_URL` to the backend URL **before** building, because it is compiled into the app. Then run `npm ci`, `npm run build` and `npm start`.
3. **Check it:** open `/listings`, create a trip, and make one AI plan.

Trip links work like passwords. If your host logs request paths, limit who can read those logs.
