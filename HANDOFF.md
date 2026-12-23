# HANDOFF.md — Session State & Token Handoff

> **Rule:** Every AI agent session MUST update this file before concluding so another session or model can resume seamlessly.

## Current Status
- **Phase:** Step 4 of 6 — itinerary API and trip builder implemented
- **Active Branch:** `feat/itineraries`. Branches are stacked; merge the PRs in this order: `feat/domain-schema-contract`, `feat/listings-api`, `feat/listing-pages`, `feat/itineraries`.
- **Last Verified:** 2026-12-23
  - Backend: `npm run check` and `npm test` (30 tests), also through the `pg` driver against PGlite's wire-protocol server
  - Frontend: `npm run lint`, `npm test` (8 tests), `npm run build`
  - Built app in headless Chromium: listing pages, and creating, editing, sharing and deleting a trip, on desktop and mobile widths, including with the backend stopped
- **Not yet verified:** a real PostgreSQL server; CI runs the tests and a smoke test against one on the first PR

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
- [x] Migration runner, 31 curated listings in four provinces, listings API, backend tests in CI
- [x] `/listings` with search, filters and pagination in the URL, and `/listings/[slug]`
- [x] Itinerary API with separate view and edit links, `/trips/new`, and the `/trips/[token]` builder

---

## Active Branch & Unfinished Tasks
1. ~~Schema and API contract~~ (`feat/domain-schema-contract`)
2. ~~Database layer, seed data, listings API and backend tests~~ (`feat/listings-api`)
3. ~~Listing browse and detail pages~~ (`feat/listing-pages`)
4. ~~Itinerary API and builder UI~~ (`feat/itineraries`)
5. Gemini itinerary generation
6. End-to-end checks, polish and deployment

---

## Known Issues / Blockers
- A Gemini API key is needed to verify step 5 against the real service.
- Docker Hub timed out on this machine on 2026-12-23. `psql` here is a lerd shim that tries to download a PostGIS image; use PGlite for tests that need Postgres.
- The `gh` CLI is not installed, so PRs must be opened on GitHub.
- Seed prices and coordinates are estimates and need checking before launch. Listings have no photos yet, and the UI ignores `imageUrl` until they do.
- `/listings/<unknown>` and `/trips/<unknown>` show a not-found page with status `200` and a `noindex` tag, because Next.js has already started streaming.
- A lost edit link cannot be recovered, and trips are never deleted automatically.
- Rate limits are kept in memory, so they reset on restart and apply per backend instance. Set `TRUST_PROXY` when deploying behind a proxy.
- Frontend tests cover helper functions only; browser checks were run by hand.

---

## Exact Next Prompt for Next Session
```text
Read AGENTS.md, HANDOFF.md, and API_CONTRACT.md first.
Read frontend/AGENTS.md and the relevant guides in frontend/node_modules/next/dist/docs/ before writing Next.js code.
Implement step 5 on a new branch `feat/ai-itineraries`, stacked on `feat/itineraries`: `POST /api/itineraries/generate` as specified in API_CONTRACT.md section 4, using the Gemini Interactions API in @google/genai, with tests that use a fake model, then an AI option on `/trips/new`. Verify it against the real service if GEMINI_API_KEY is set.
```
