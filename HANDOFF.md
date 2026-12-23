# HANDOFF.md — Session State & Token Handoff

> **Rule:** Every AI agent session MUST update this file before concluding so another session or model can resume seamlessly.

## Current Status
- **Phase:** Step 6 of 6 — code complete; not merged, not deployed
- **Active Branch:** `chore/e2e-and-deploy`, which contains all the work. The branches are stacked: `feat/domain-schema-contract`, `feat/listings-api`, `feat/listing-pages`, `feat/itineraries`, `feat/ai-itineraries`, `chore/e2e-and-deploy`.
- **Last Verified:** 2026-12-23
  - Backend: `npm run check` and `npm test` (41 tests), in-process and against PostgreSQL 16
  - Frontend: `npm run lint`, `npm test` (8 tests), `npm run build`, `npm run test:e2e` (8 browser tests, run twice)
- **Not yet verified:** the GitHub Actions workflow, which has not run yet, and AI planning against the real Gemini service (tested with the real SDK and a fake server)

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
- [x] Browser tests in CI, and a deployment guide in `README.md`

---

## Active Branch & Unfinished Tasks
1. ~~Schema and API contract~~ (`feat/domain-schema-contract`)
2. ~~Database layer, seed data, listings API and backend tests~~ (`feat/listings-api`)
3. ~~Listing browse and detail pages~~ (`feat/listing-pages`)
4. ~~Itinerary API and builder UI~~ (`feat/itineraries`)
5. ~~Gemini itinerary generation~~ (`feat/ai-itineraries`)
6. ~~Browser tests and deployment guide~~ (`chore/e2e-and-deploy`)

Remaining, and needing the project owner:
- Open and merge the PRs, and fix anything CI reports.
- Set `GEMINI_API_KEY` and judge the quality of real AI plans.
- Check the facts in `backend/db/seeds/listings.js`, and add photos.
- Choose hosting and deploy.

---

## Known Issues / Blockers
- A Gemini API key is needed to check the quality of real AI plans. The model is `gemini-3.5-flash-lite`; change it with `GEMINI_MODEL`.
- Docker Hub timed out on this machine on 2026-12-23; `public.ecr.aws/docker/library/postgres:16-alpine` worked. `psql` here is a lerd shim that starts a container. PGlite shares one session between connections, so test concurrency against a real server with `TEST_DATABASE_URL`.
- The `gh` CLI is not installed, so PRs must be opened on GitHub.
- Seed prices and coordinates are estimates and need checking before launch. Listings have no photos yet, and the UI ignores `imageUrl` until they do.
- `/listings/<unknown>` and `/trips/<unknown>` show a not-found page with status `200` and a `noindex` tag, because Next.js has already started streaming.
- A lost edit link cannot be recovered, and trips are never deleted automatically.
- Rate limits are kept in memory, so they reset on restart and apply per backend instance. Set `TRUST_PROXY` when deploying behind a proxy.
- Next.js keeps the previous page mounted but hidden, so browser tests should look inside `getByRole("main")` or a named region.

---

## Exact Next Prompt for Next Session
```text
Read AGENTS.md, HANDOFF.md, and API_CONTRACT.md first.
The code is complete on `chore/e2e-and-deploy`. Check whether its PR has passed CI and fix any failures.
If GEMINI_API_KEY is set in backend/.env, generate several real plans (different provinces, lengths, budgets, and both languages), judge them against the rules in backend/src/planning.js, and improve the prompt where they fall short.
Then follow the Deployment section of README.md for the hosts the project owner has chosen.
```
