import assert from "node:assert/strict";
import { test } from "node:test";
import type { ItineraryItem } from "./api.ts";
import { dayLabel, moveItem, readNumber, readText } from "./trips.ts";

const item = (id: string, dayNumber: number): ItineraryItem => ({
  id,
  dayNumber,
  listing: null,
  title: id,
  note: null,
  startTime: null,
  durationMinutes: null,
  estimatedCostIdr: null,
});

test("moves an item only within its day", () => {
  const items = [item("a", 1), item("b", 1), item("c", 2)];
  assert.deepEqual(moveItem(items, "b", -1)?.map((i) => i.id), ["b", "a", "c"]);
  assert.equal(moveItem(items, "a", -1), null);
  assert.equal(moveItem(items, "b", 1), null);
  assert.equal(moveItem(items, "c", 1), null);
  assert.equal(moveItem(items, "missing", 1), null);
});

test("labels days, across month ends", () => {
  assert.equal(dayLabel(null, 2), "Day 2");
  assert.equal(dayLabel("2027-01-31", 1), "Day 1 · Sun, 31 Jan");
  assert.equal(dayLabel("2027-01-31", 2), "Day 2 · Mon, 1 Feb");
});

test("reads blank form fields as null", () => {
  const form = new FormData();
  form.set("blank", "  ");
  form.set("zero", "0");
  assert.equal(readText(form, "blank"), null);
  assert.equal(readNumber(form, "blank"), null);
  assert.equal(readNumber(form, "missing"), null);
  assert.equal(readNumber(form, "zero"), 0);
});
