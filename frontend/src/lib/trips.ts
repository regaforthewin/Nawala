import type { ItemInput, ItineraryItem } from "./api.ts";

export function toItemInput(item: ItineraryItem): ItemInput {
  return {
    dayNumber: item.dayNumber,
    listingId: item.listing?.id ?? null,
    title: item.title,
    note: item.note,
    startTime: item.startTime,
    durationMinutes: item.durationMinutes,
    estimatedCostIdr: item.estimatedCostIdr,
  };
}

/**
 * Swaps an item with its neighbour in the same day. Returns null when there is none.
 * Items must be in the API's order: by day, then position.
 */
export function moveItem(
  items: ItineraryItem[],
  id: string,
  step: -1 | 1,
): ItineraryItem[] | null {
  const from = items.findIndex((item) => item.id === id);
  const to = from + step;
  if (from < 0 || items[to]?.dayNumber !== items[from].dayNumber) return null;
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

// Fixed names rather than Intl, whose punctuation varies between runtimes and would
// make the server and browser render different text.
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function dayLabel(startDate: string | null, dayNumber: number): string {
  if (!startDate) return `Day ${dayNumber}`;
  // Dates have no time zone, so they are handled as UTC to avoid shifting a day.
  const date = new Date(`${startDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + dayNumber - 1);
  const weekday = WEEKDAYS[date.getUTCDay()];
  return `Day ${dayNumber} · ${weekday}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** Reads an optional text field. Blank means null. */
export function readText(form: FormData, name: string): string | null {
  return String(form.get(name) ?? "").trim() || null;
}

/** Reads an optional number field. Blank means null. */
export function readNumber(form: FormData, name: string): number | null {
  const value = readText(form, name);
  return value === null ? null : Number(value);
}
