# HANDOFF.md — Session State & Token Handoff

> **Rule:** Every AI agent session MUST update this file before concluding so another session or model can resume seamlessly.

## Current Status
- **Phase:** Step 5 of 6 — AI itinerary generation implemented
- **Active Branch:** `feat/ai-itineraries`. Branches are stacked; merge the PRs in this order: `feat/domain-schema-contract`, `feat/listings-api`, `feat/listing-pages`, `feat/itineraries`, `feat/ai-itineraries`.
- **Last Verified:** 2026-12-23
  - Backend: `npm run check` and `npm test` (41 tests), in-process and against PostgreSQL 16
  - Frontend: `npm run lint`, `npm test` (8 tests), `npm run build`
  - Built app in headless Chromium: listings, trips and AI planning, on desktop and mobile widths, including with the backend stopped
- **Not yet verified:** AI planning against the real Gemini service. It was tested with the real SDK and a fake server, because no API key was available.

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
- [x] AI itineraries with Gemini: `POST /api/itineraries/generate` and the AI form on `/trips/new`

---

## Active Branch & Unfinished Tasks
1. ~~Schema and API contract~~ (`feat/domain-schema-contract`)
2. ~~Database layer, seed data, listings API and backend tests~~ (`feat/listings-api`)
3. ~~Listing browse and detail pages~~ (`feat/listing-pages`)
4. ~~Itinerary API and builder UI~~ (`feat/itineraries`)
5. ~~Gemini itinerary generation~~ (`feat/ai-itineraries`)
6. End-to-end checks, polish and deployment

---

## Known Issues / Blockers
- A Gemini API key is needed to check the quality of real AI plans. The model is `gemini-3.5-flash-lite`; change it with `GEMINI_MODEL`.
- Docker Hub timed out on this machine on 2026-12-23; `public.ecr.aws/docker/library/postgres:16-alpine` worked. `psql` here is a lerd shim that starts a container. PGlite shares one session between connections, so test concurrency against a real server with `TEST_DATABASE_URL`.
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
Implement step 6 on a new branch `chore/e2e-and-deploy`, stacked on `feat/ai-itineraries`: browser tests in CI and a deployment guide.
```
