import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { openDatabase } from "../src/db.js";
import { startApi } from "./helpers.js";

let api;
before(async () => {
  api = await startApi(null);
});
after(() => api.close());

test("health works without a database", async () => {
  const { status, body } = await api.request("/api/health");
  assert.equal(status, 200);
  assert.equal(body.status, "ok");
});

test("data routes return 503 when no database is configured", async () => {
  const { status, body } = await api.request("/api/listings");
  assert.equal(status, 503);
  assert.deepEqual(body, { error: "Database unavailable" });
});

test("data routes return 503 when PostgreSQL is unreachable", async () => {
  const db = await openDatabase("postgres://nobody@127.0.0.1:1/none");
  const unreachable = await startApi(db);
  try {
    assert.equal((await unreachable.request("/api/listings")).status, 503);
  } finally {
    await unreachable.close();
    await db.close();
  }
});

test("errors are JSON", async () => {
  const cases = [
    ["/api/nope", {}, 404, "Not found"],
    ["/api/health", { method: "POST", body: "{bad" }, 400, "Malformed JSON"],
    ["/api/health", { method: "POST", json: "a".repeat(200_000) }, 413, "Request body too large"],
    ["/api/listings/%E0%A4%A", {}, 400, "Malformed URL"],
  ];
  for (const [path, options, status, error] of cases) {
    const response = await api.request(path, options);
    assert.equal(response.status, status, path);
    assert.deepEqual(response.body, { error });
  }
});
