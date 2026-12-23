import { migrate } from "../db/migrate.js";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/db.js";

export async function openTestDatabase() {
  const db = await openDatabase("pglite:memory");
  await migrate(db);
  return db;
}

/** Serves the API on a free port. `request` returns { status, headers, body }. */
export async function startApi(db) {
  const app = createApp({ db, frontendUrl: "http://localhost:3000" });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  return {
    async request(path, { method = "GET", json, body } = {}) {
      const response = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: json === undefined ? body : JSON.stringify(json),
      });
      const text = await response.text();
      return {
        status: response.status,
        headers: response.headers,
        body: text ? JSON.parse(text) : null,
      };
    },
    close: () =>
      new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
      }),
  };
}
