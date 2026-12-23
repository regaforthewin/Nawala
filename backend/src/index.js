import dotenv from "dotenv";
import { createApp } from "./app.js";
import { openDatabase } from "./db.js";
import { createGeminiPlanner } from "./gemini.js";

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";
const { DATABASE_URL, GEMINI_API_KEY } = process.env;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const AI_DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 100);
const TRUST_PROXY = Number(process.env.TRUST_PROXY) || false;

if (!DATABASE_URL) {
  console.warn("DATABASE_URL is not set: data endpoints will return 503.");
}
if (!GEMINI_API_KEY) {
  console.warn("GEMINI_API_KEY is not set: AI itinerary generation will return 503.");
}

const db = DATABASE_URL ? await openDatabase(DATABASE_URL) : null;
const app = createApp({
  db,
  frontendUrl: FRONTEND_URL,
  trustProxy: TRUST_PROXY,
  planner: GEMINI_API_KEY
    ? createGeminiPlanner({ apiKey: GEMINI_API_KEY, model: GEMINI_MODEL })
    : null,
  aiDailyLimit: AI_DAILY_LIMIT,
});

const server = app.listen(PORT, () => {
  console.log(`Nawala backend listening on http://localhost:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      await db?.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
