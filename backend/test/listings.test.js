import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { migrate } from "../db/migrate.js";
import { seed } from "../db/seed.js";
import { listings } from "../db/seeds/listings.js";
import { openTestDatabase, startApi } from "./helpers.js";

let db;
let api;
before(async () => {
  db = await openTestDatabase();
  await seed(db);
  await db.query(`INSERT INTO listings
    (slug, type, name, summary, description, province, city, latitude, longitude, is_published, tags)
    VALUES
    ('hidden', 'food', 'Hidden', 'S', 'D', 'Hidden Province', 'C', 0, 0, false, '{hidden}'),
    ('no-price', 'food', 'Unpriced 100% real', 'S', 'D', 'Bali', 'C', 0, 0, true, '{}')`);
  api = await startApi(db);
});
after(async () => {
  await api.close();
  await db.close();
});

const list = async (query) => {
  const { status, body } = await api.request(`/api/listings?${query}`);
  assert.equal(status, 200, JSON.stringify(body));
  return body;
};

test("migrating again changes nothing", async () => {
  assert.deepEqual(await migrate(db), []);
});

test("reseeding updates in place and keeps ids", async () => {
  const ids = "SELECT id FROM listings ORDER BY slug";
  const before = (await db.query(ids)).rows;
  await db.query("UPDATE listings SET name = 'Changed' WHERE slug = 'tanah-lot'");
  await seed(db);
  assert.deepEqual((await db.query(ids)).rows, before);
  assert.equal((await api.request("/api/listings/tanah-lot")).body.name, "Tanah Lot");
});

test("pages cover every published listing once, in name order", async () => {
  const names = [];
  for (let page = 1; ; page++) {
    const body = await list(`page=${page}&pageSize=10`);
    assert.equal(body.total, listings.length + 1);
    if (body.items.length === 0) break;
    names.push(...body.items.map((item) => item.name));
  }
  assert.equal(new Set(names).size, listings.length + 1);
  assert.ok(!names.includes("Hidden"));
});

test("defaults to page 1 with 12 items", async () => {
  const body = await list("");
  assert.equal(body.page, 1);
  assert.equal(body.pageSize, 12);
  assert.equal(body.items.length, 12);
});

test("filters combine", async () => {
  const { items } = await list("province=Bali&type=destination&tag=sunset");
  assert.deepEqual(items.map((item) => item.slug), ["pura-luhur-uluwatu", "tanah-lot"]);
});

test("search ignores case and treats wildcards literally", async () => {
  assert.equal((await list("q=TANAH")).items[0].slug, "tanah-lot");
  assert.deepEqual((await list("q=100%25")).items.map((i) => i.slug), ["no-price"]);
  assert.equal((await list("q=_")).total, 0);
});

test("maxPriceIdr includes free listings and excludes unknown prices", async () => {
  const slugs = (await list("maxPriceIdr=0")).items.map((item) => item.slug);
  assert.deepEqual(slugs, ["malioboro"]);
  const bali = await list("maxPriceIdr=2000000000&province=Bali&pageSize=50");
  assert.ok(!bali.items.some((item) => item.slug === "no-price"));
});

test("rejects invalid queries with field details", async () => {
  for (const [query, field] of [
    ["type=hotel", "type"],
    ["page=0", "page"],
    ["page=1.5", "page"],
    ["pageSize=51", "pageSize"],
    ["maxPriceIdr=-1", "maxPriceIdr"],
    ["maxPriceIdr=9999999999", "maxPriceIdr"],
    ["q=", "q"],
    ["tag=a&tag=b", "tag"],
    ["nope=1", "nope"],
  ]) {
    const { status, body } = await api.request(`/api/listings?${query}`);
    assert.equal(status, 400, query);
    assert.equal(body.error, "Validation failed");
    assert.equal(body.details[0].field, field, query);
  }
});

test("detail matches the contract", async () => {
  const { status, body } = await api.request("/api/listings/kebun-raya-bogor");
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(body).sort(), [
    "city", "description", "durationMinutes", "id", "imageCredit", "imageUrl", "latitude",
    "longitude", "name", "price", "province", "slug", "sourceUrl", "summary", "tags", "type",
    "updatedAt",
  ]);
  assert.deepEqual(body.price, { minIdr: 15000, maxIdr: 30000, unit: "person" });
  assert.match(body.updatedAt, /^\d{4}-\d\d-\d\dT.*Z$/);
  assert.equal((await api.request("/api/listings/no-price")).body.price, null);
});

test("unknown and unpublished listings return 404", async () => {
  assert.equal((await api.request("/api/listings/nope")).status, 404);
  assert.equal((await api.request("/api/listings/hidden")).status, 404);
});

test("filters list only published values", async () => {
  const { body } = await api.request("/api/listing-filters");
  assert.deepEqual(body.types, ["activity", "destination", "food", "stay"]);
  assert.deepEqual(body.provinces, ["Bali", "DI Yogyakarta", "Jawa Barat", "Nusa Tenggara Timur"]);
  assert.ok(body.tags.includes("nature") && !body.tags.includes("hidden"));
});

test("every seeded province offers all four listing types", () => {
  for (const province of new Set(listings.map((l) => l.province))) {
    const types = new Set(listings.filter((l) => l.province === province).map((l) => l.type));
    assert.equal(types.size, 4, province);
  }
});
