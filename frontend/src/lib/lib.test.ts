import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDuration, formatPrice } from "./format.ts";
import { listingsHref, parseListingQuery } from "./listing-query.ts";

test("parses valid filters", () => {
  assert.deepEqual(
    parseListingQuery({ q: " tanah ", type: "food", province: "Bali", tag: "beach", page: "3" }),
    { q: "tanah", type: "food", province: "Bali", tag: "beach", page: 3 },
  );
});

test("drops empty and invalid filters", () => {
  const empty = { q: undefined, type: undefined, province: undefined, tag: undefined, page: 1 };
  assert.deepEqual(parseListingQuery({ q: "", type: "hotel", page: "0" }), empty);
  for (const page of ["-1", "1.5", "abc", "99999999"]) {
    assert.equal(parseListingQuery({ page }).page, 1, page);
  }
  assert.equal(parseListingQuery({ q: "a".repeat(200) }).q?.length, 100);
  assert.equal(parseListingQuery({ q: ["first", "second"] }).q, "first");
});

test("builds URLs that round-trip", () => {
  assert.equal(listingsHref({ page: 1 }), "/listings");
  const query = { q: "a&b=c", type: undefined, province: "Jawa Barat", tag: undefined, page: 2 };
  const url = new URL(listingsHref(query), "http://x");
  assert.deepEqual(parseListingQuery(Object.fromEntries(url.searchParams)), query);
});

test("formats prices", () => {
  assert.equal(formatPrice(null), "Price unknown");
  assert.equal(formatPrice({ minIdr: 0, maxIdr: 0, unit: "person" }), "Free");
  assert.equal(
    formatPrice({ minIdr: 15000, maxIdr: 30000, unit: "person" }),
    "Est. Rp15.000–30.000 / person",
  );
  assert.equal(
    formatPrice({ minIdr: 50000, maxIdr: 50000, unit: "night" }),
    "Est. Rp50.000 / night",
  );
});

test("formats durations", () => {
  assert.equal(formatDuration(45), "45 min");
  assert.equal(formatDuration(120), "2 hr");
  assert.equal(formatDuration(75), "1 hr 15 min");
});
