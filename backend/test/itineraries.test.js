import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { seed } from "../db/seed.js";
import { openTestDatabase, startApi } from "./helpers.js";

let db;
let api;
let listing;
before(async () => {
  db = await openTestDatabase();
  await seed(db);
  api = await startApi(db);
  listing = (await api.request("/api/listings/tanah-lot")).body;
});
after(async () => {
  await api.close();
  await db.close();
});

const BASE = "/api/itineraries";

async function createTrip(fields = {}) {
  const { status, body } = await api.request(BASE, {
    method: "POST",
    json: { title: "Bali", dayCount: 3, ...fields },
  });
  assert.equal(status, 201, JSON.stringify(body));
  return { url: `${BASE}/${body.editToken}`, viewUrl: `${BASE}/${body.itinerary.viewToken}`, ...body };
}

const putItems = (url, items) => api.request(`${url}/items`, { method: "PUT", json: { items } });

test("creates and reads an itinerary", async () => {
  const trip = await createTrip({ startDate: "2027-01-31", budgetIdr: 2_000_000_000 });
  const { status, body, headers } = await api.request(trip.url);
  assert.equal(status, 200);
  assert.equal(headers.get("cache-control"), "no-store");
  assert.deepEqual(body, trip.itinerary);
  assert.deepEqual(Object.keys(body).sort(), [
    "access", "budgetIdr", "createdAt", "dayCount", "estimatedTotalIdr", "items", "source",
    "startDate", "title", "travelers", "updatedAt", "viewToken",
  ]);
  assert.equal(body.startDate, "2027-01-31");
  assert.equal(body.travelers, 1);
  assert.equal(body.source, "manual");
});

test("a view link reads but cannot write or reveal the edit link", async () => {
  const trip = await createTrip();
  const { body } = await api.request(trip.viewUrl);
  assert.equal(body.access, "view");
  assert.equal(body.viewToken, null);
  assert.ok(!JSON.stringify(body).includes(trip.editToken));

  for (const [path, options] of [
    [trip.viewUrl, { method: "PATCH", json: { title: "Hacked" } }],
    [`${trip.viewUrl}/items`, { method: "PUT", json: { items: [] } }],
    [trip.viewUrl, { method: "DELETE" }],
  ]) {
    assert.equal((await api.request(path, options)).status, 403, options.method);
  }
  assert.equal((await api.request(trip.url)).body.title, "Bali");
});

test("stores neither token", async () => {
  const trip = await createTrip();
  const { rows } = await db.query(
    "SELECT encode(edit_token_hash, 'hex') AS e, encode(view_token_hash, 'hex') AS v FROM itineraries",
  );
  for (const token of [trip.editToken, trip.itinerary.viewToken]) {
    const hex = Buffer.from(token, "base64url").toString("hex");
    assert.ok(rows.every((row) => row.e !== hex && row.v !== hex));
  }
});

test("unknown and malformed tokens return 404", async () => {
  for (const token of ["x", "A".repeat(43)]) {
    assert.equal((await api.request(`${BASE}/${token}`)).status, 404);
    assert.equal((await api.request(`${BASE}/${token}`, { method: "DELETE" })).status, 404);
  }
});

test("replaces items, keeping order within each day", async () => {
  const trip = await createTrip();
  const { status, body } = await putItems(trip.url, [
    { dayNumber: 2, title: "Lunch", startTime: "12:30", estimatedCostIdr: 50_000 },
    { dayNumber: 1, listingId: listing.id.toUpperCase(), durationMinutes: 90, estimatedCostIdr: 60_000 },
    { dayNumber: 2, title: "Beach", note: "Bring a hat" },
  ]);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(
    body.items.map((i) => [i.dayNumber, i.title, i.startTime]),
    [[1, "Tanah Lot", null], [2, "Lunch", "12:30"], [2, "Beach", null]],
  );
  assert.equal(body.items[0].listing.slug, "tanah-lot");
  assert.equal(body.estimatedTotalIdr, 110_000);

  const replaced = await putItems(trip.url, [{ dayNumber: 3, title: "Only" }]);
  assert.equal(replaced.body.items.length, 1);
  assert.deepEqual((await putItems(trip.url, [])).body.items, []);
});

test("fills omitted fields from the listing, but keeps explicit nulls", async () => {
  const trip = await createTrip({ travelers: 3 });
  const stay = (await api.request("/api/listings/bambu-indah")).body;
  const { body } = await putItems(trip.url, [
    { dayNumber: 1, listingId: listing.id },
    { dayNumber: 1, listingId: listing.id, durationMinutes: null, estimatedCostIdr: null },
    { dayNumber: 1, listingId: stay.id },
  ]);
  assert.deepEqual(
    body.items.map((i) => [i.durationMinutes, i.estimatedCostIdr]),
    // 52,500 each for three people; 4,750,000 a night for each of two rooms.
    [[120, 157_500], [null, null], [null, 9_500_000]],
  );
});

test("a rejected replace keeps the previous items", async () => {
  const trip = await createTrip();
  await putItems(trip.url, [{ dayNumber: 1, title: "Keep" }]);
  for (const [item, field] of [
    [{ dayNumber: 4, title: "X" }, "items.1.dayNumber"],
    [{ dayNumber: 1, listingId: "00000000-0000-4000-8000-000000000000" }, "items.1.listingId"],
    [{ dayNumber: 1 }, "items.1.title"],
    [{ dayNumber: 1, title: "X", startTime: "24:00" }, "items.1.startTime"],
    [{ dayNumber: 1, title: "a\0b" }, "items.1.title"],
    [{ dayNumber: 1, title: "X", extra: 1 }, "items.1.extra"],
  ]) {
    const { status, body } = await putItems(trip.url, [{ dayNumber: 1, title: "OK" }, item]);
    assert.equal(status, 400, field);
    assert.equal(body.details[0].field, field);
  }
  assert.deepEqual((await api.request(trip.url)).body.items.map((i) => i.title), ["Keep"]);
});

test("an unpublished listing leaves the stop readable", async () => {
  const trip = await createTrip();
  await putItems(trip.url, [{ dayNumber: 1, listingId: listing.id }]);
  await db.query("UPDATE listings SET is_published = false WHERE id = $1", [listing.id]);
  try {
    const [item] = (await api.request(trip.url)).body.items;
    assert.equal(item.listing, null);
    assert.equal(item.title, "Tanah Lot");
  } finally {
    await db.query("UPDATE listings SET is_published = true WHERE id = $1", [listing.id]);
  }
});

test("patches only the given fields", async () => {
  const trip = await createTrip({ startDate: "2027-01-31", travelers: 4 });
  const { status, body } = await api.request(trip.url, {
    method: "PATCH",
    json: { title: "New", startDate: null },
  });
  assert.equal(status, 200);
  assert.equal(body.title, "New");
  assert.equal(body.startDate, null);
  assert.equal(body.travelers, 4);
});

test("refuses to drop days that still have stops", async () => {
  const trip = await createTrip();
  const setDays = (dayCount) => api.request(trip.url, { method: "PATCH", json: { dayCount } });
  await putItems(trip.url, [{ dayNumber: 2, title: "X" }]);
  assert.equal((await setDays(1)).status, 409);
  assert.equal((await setDays(2)).status, 200);
  assert.equal((await setDays(14)).status, 200);
});

test("rejects invalid trips", async () => {
  const bad = [
    [undefined, ""],
    [{ dayCount: 3 }, "title"],
    [{ title: " ", dayCount: 3 }, "title"],
    [{ title: "T", dayCount: 15 }, "dayCount"],
    [{ title: "T", dayCount: "3" }, "dayCount"],
    [{ title: "T", dayCount: 3, startDate: "2027-02-30" }, "startDate"],
    [{ title: "T", dayCount: 3, budgetIdr: 1.5 }, "budgetIdr"],
    [{ title: "T", dayCount: 3, source: "ai" }, "source"],
  ];
  // A separate server, so these do not use up the shared create limit.
  const other = await startApi(db);
  try {
    for (const [json, field] of bad) {
      const { status, body } = await other.request(BASE, { method: "POST", json });
      assert.equal(status, 400, JSON.stringify(json));
      if (field) assert.equal(body.details[0].field, field);
    }
  } finally {
    await other.close();
  }
  const trip = await createTrip();
  assert.equal((await api.request(trip.url, { method: "PATCH", json: {} })).status, 400);
});

test("deletes the itinerary for both links", async () => {
  const trip = await createTrip();
  const { status, body } = await api.request(trip.url, { method: "DELETE" });
  assert.equal(status, 204);
  assert.equal(body, null);
  assert.equal((await api.request(trip.url)).status, 404);
  assert.equal((await api.request(trip.viewUrl)).status, 404);
});

test("concurrent writes to one trip both succeed", async () => {
  const trip = await createTrip();
  const results = await Promise.all(
    ["A", "B", "C"].map((title) => putItems(trip.url, [{ dayNumber: 1, title }])),
  );
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.equal((await api.request(trip.url)).body.items.length, 1);
});

test("limits how many trips one client can create", async () => {
  const limited = await startApi(db);
  try {
    const create = () =>
      limited.request(BASE, { method: "POST", json: { title: "T", dayCount: 1 } });
    for (let i = 0; i < 100; i++) assert.equal((await create()).status, 201);
    const { status, body, headers } = await create();
    assert.equal(status, 429);
    assert.ok(body.error);
    assert.ok(Number(headers.get("retry-after")) > 0);
  } finally {
    await limited.close();
  }
});
