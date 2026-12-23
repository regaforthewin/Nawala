import { randomBytes } from "node:crypto";
import { migrate } from "../db/migrate.js";
import { createApp } from "../src/app.js";
import { openDatabase } from "../src/db.js";

/**
 * Opens an empty, migrated database: in-process by default, or a new schema on the
 * server at TEST_DATABASE_URL, so test files can run side by side.
 */
export async function openTestDatabase() {
  const serverUrl = process.env.TEST_DATABASE_URL;
  if (!serverUrl) {
    const db = await openDatabase("pglite:memory");
    await migrate(db);
    return db;
  }

  const schema = `test_${randomBytes(6).toString("hex")}`;
  const url = new URL(serverUrl);
  url.searchParams.set("options", `-c search_path=${schema}`);
  const db = await openDatabase(url.href);
  await db.exec(`CREATE SCHEMA ${schema}`);
  await migrate(db);
  return {
    ...db,
    async close() {
      await db.exec(`DROP SCHEMA ${schema} CASCADE`);
      await db.close();
    },
  };
}

/** Serves the API on a free port. `request` returns { status, headers, body }. */
export async function startApi(db, options = {}) {
  const app = createApp({ db, frontendUrl: "http://localhost:3000", ...options });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  return {
    async request(path, { method = "GET", json, body, signal } = {}) {
      const response = await fetch(base + path, {
        method,
        signal,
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
