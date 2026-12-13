# API_CONTRACT.md — Nawala Backend REST Contract

Base URL (Local): `http://localhost:5000`

## Conventions
- All request and response bodies use `application/json`.
- Timestamps use ISO 8601 UTC strings (`new Date().toISOString()`).
- Error responses follow `{ "error": "<message>" }` with standard HTTP status codes (`400`, `404`, `500`).

---

## Endpoints

### 1. Health Check
- **Method & Path:** `GET /api/health`
- **Purpose:** Verifies that the Express API server is running and reachable from the frontend.
- **Response (`200 OK`):**
  ```json
  {
    "status": "ok",
    "timestamp": "2026-12-13T11:38:47.000Z"
  }
  ```

---

> *Domain endpoints (travel listings, itineraries, AI tools) will be specified here after schema design.*
