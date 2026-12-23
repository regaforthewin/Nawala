# HANDOFF.md — Session State & Token Handoff

> **Rule:** Every AI agent session MUST update this file before concluding so another session or model can resume seamlessly.

## Current Status
- **Phase:** Step 1 of 6 — domain schema and API contract designed; no domain routes implemented yet
- **Active Branch:** `feat/domain-schema-contract`
- **Last Verified:** 2026-12-23
  - Frontend `npm run lint` and `npm run build` pass (run before the `.gitignore` change; no frontend code changed since)
  - Backend `npm run check` passes; `200`, `400`, `404` and `413` responses are JSON
  - `001_init.sql` applies cleanly and its constraints hold in PGlite 0.6.4 (not yet run on a PostgreSQL server)

---

## Product Decisions (confirmed 2026-12-23)
- **Database:** PostgreSQL
- **AI provider:** Google Gemini
- **Accounts:** none; itineraries are opened through separate private view and edit links
- **Listings:** curated destinations, stays, food and activities across Indonesia, loaded from seed data

---

## Completed Milestones
- [x] Day 0 monorepo skeleton, health endpoint, status badge and CI
- [x] PostgreSQL schema (`backend/db/migrations/001_init.sql`)
- [x] Listings, itineraries and AI generation endpoints specified in `API_CONTRACT.md`
- [x] Backend returns JSON for unknown routes, malformed JSON, oversized bodies and unexpected errors
- [x] `frontend/.env.example` is no longer ignored by git, so the README setup works on a fresh clone

---

## Active Branch & Unfinished Tasks
1. ~~Schema and API contract~~ (this branch)
2. Database connection, migration runner, seed data, listings API and backend tests
3. Listing browse and detail pages
4. Itinerary API and builder UI
5. Gemini itinerary generation
6. End-to-end checks, polish and deployment

---

## Known Issues / Blockers
- A Gemini API key is needed to verify step 5 against the real service.
- Docker Hub timed out on this machine on 2026-12-23. `psql` here is a lerd shim that tries to download a PostGIS image; use PGlite for tests that need Postgres.
- The `gh` CLI is not installed, so PRs must be opened on GitHub.
- CI has no automated tests yet, only lint, build, syntax and health checks.

---

## Exact Next Prompt for Next Session
```text
Read AGENTS.md, HANDOFF.md, and API_CONTRACT.md first.
Implement step 2 on a new branch `feat/listings-api`: a PostgreSQL connection using DATABASE_URL, a migration runner for backend/db/migrations, curated Indonesia seed data, and the three listings endpoints exactly as specified in API_CONTRACT.md.
Add backend tests that run against PGlite, run them in CI, and mark the endpoints as implemented in API_CONTRACT.md.
```
