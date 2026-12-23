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
