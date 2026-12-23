# AGENTS.md — Nawala Engineering & AI Agent Guardrails

## 1. Monorepo Structure
Nawala is an AI-assisted travel listing and itinerary platform organized as two isolated Node.js workspaces:
- `/frontend` — Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, `framer-motion`, `lucide-react`
- `/backend` — Node.js 22, Express (ES Modules), `cors`, `dotenv`
- Root files:
  - `AGENTS.md` — Project conventions and AI agent rules
  - `HANDOFF.md` — Persistent session-state and token-handoff tracker
  - `API_CONTRACT.md` — Shared REST API request/response contract
  - `.github/workflows/ci.yml` — PR checks targeting `main`

Each workspace manages its own `package.json`, `package-lock.json`, `node_modules`, and `.env` file. Do not hoist or share `node_modules` at the repository root.

---

## 2. Git & Branching Rules (STRICT)
- **NEVER push directly to `main`** after Day 0 initialization.
- Always create a feature/fix/chore branch (e.g., `feat/itinerary-builder`, `fix/health-cors`) and open a Pull Request targeting `main`.
- All PRs must pass `.github/workflows/ci.yml` before merging.
- Never commit `.env` files, secrets, or `node_modules/`. Only commit `.env.example` templates.

---

## 3. Code Conventions
### Frontend (`/frontend`)
- **Strict TypeScript:** Avoid `any`; define explicit interfaces for API payloads and component props.
- **Centralized API Client:** **NEVER** call raw `fetch(...)` inside pages or UI components. All backend HTTP requests must go through `src/lib/api.ts`.
- **Environment Variables:** Read backend base URL from `NEXT_PUBLIC_API_URL` (default `http://localhost:5000`).
- **UI & Motion:** Use `lucide-react` for icons and `framer-motion` for transitions. Keep client components (`"use client"`) scoped to interactive leaves.

### Backend (`/backend`)
- **ES Modules Only:** Use `import`/`export` syntax (`"type": "module"` in `package.json`).
- **Clean REST JSON:** Always return consistent JSON payloads with appropriate HTTP status codes.
- **CORS & Config:** Configure `cors` via `FRONTEND_URL` and server port via `PORT` in `.env`.
- **Private Links:** Itinerary tokens work like passwords. Never log them or store them unhashed.
- **Contract First:** Any new or modified endpoint must be documented in `API_CONTRACT.md` in the same PR.

---

## 4. Mandatory Session Handoff Rule
**Before ending any AI coding session (or when approaching token/context limits), you MUST update `HANDOFF.md`** with:
1. Updated `Current Status`
2. Newly `Completed Milestones`
3. `Active Branch & Unfinished Tasks`
4. `Known Issues / Blockers`
5. A self-contained `Exact Next Prompt for Next Session` so the next agent or model can resume immediately without re-discovering context.
