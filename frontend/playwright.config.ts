import { defineConfig, devices } from "@playwright/test";

const APP_URL = "http://localhost:3000";
const FAKE_GEMINI_PORT = 5099;

/**
 * Runs the built frontend, the real backend with an in-process database, and a stand-in
 * for Gemini. Build first, and stop any dev servers: ports 3000 and 5000 must be free.
 */
export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: APP_URL,
    actionTimeout: 10_000,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node e2e/fake-gemini.mjs",
      url: `http://127.0.0.1:${FAKE_GEMINI_PORT}`,
      env: { PORT: String(FAKE_GEMINI_PORT) },
    },
    {
      command: "npm run db:migrate && npm run db:seed && npm start",
      cwd: "../backend",
      url: "http://localhost:5000/api/health",
      env: {
        PORT: "5000",
        FRONTEND_URL: APP_URL,
        DATABASE_URL: "pglite:./.data/e2e",
        GEMINI_API_KEY: "fake",
        GOOGLE_GEMINI_BASE_URL: `http://127.0.0.1:${FAKE_GEMINI_PORT}`,
        AI_DAILY_LIMIT: "100000",
      },
    },
    { command: "npm start", url: APP_URL },
  ],
});
