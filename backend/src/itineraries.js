import { HttpError } from "./errors.js";
import { SUMMARY_COLUMNS, toListingSummary } from "./routes/listings.js";
import { createEditToken, deriveViewToken, hashToken, isToken } from "./tokens.js";

// Dates and times are read as text: the drivers disagree on how to parse them.
const ITINERARY_COLUMNS = `id, title, source, start_date::text AS start_date, day_count,
  travelers, budget_idr, created_at, updated_at`;

/**
 * Finds an itinerary by either of its tokens, or throws 404. `lock` holds the row
 * until the transaction ends, so concurrent writes to one trip run in turn.
 */
export async function findItinerary(db, token, { lock = false } = {}) {
  if (isToken(token)) {
    const { rows } = await db.query(
      `SELECT ${ITINERARY_COLUMNS}, edit_token_hash = $1 AS can_edit FROM itineraries
       WHERE edit_token_hash = $1 OR view_token_hash = $1 ${lock ? "FOR UPDATE" : ""}`,
      [hashToken(token)],
    );
    if (rows.length > 0) return rows[0];
  }
  throw new HttpError(404, "Itinerary not found");
}

/** Like findItinerary, but throws 403 for a view token. */
export async function findEditableItinerary(tx, token) {
  const row = await findItinerary(tx, token, { lock: true });
  if (!row.can_edit) throw new HttpError(403, "This link is view-only");
  return row;
}

export async function insertItinerary(tx, { source, ...fields }) {
  const editToken = createEditToken();
  const { rows } = await tx.query(
    `INSERT INTO itineraries
       (edit_token_hash, view_token_hash, source, title, start_date, day_count, travelers, budget_idr)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
    [
      hashToken(editToken),
      hashToken(deriveViewToken(editToken)),
      source,
      fields.title,
      fields.startDate ?? null,
      fields.dayCount,
      fields.travelers,
      fields.budgetIdr ?? null,
    ],
  );
  return { id: rows[0].id, editToken };
}

/** Replaces all items. Array order becomes the position within each day. */
export async function replaceItems(tx, itineraryId, items) {
  await tx.query("DELETE FROM itinerary_items WHERE itinerary_id = $1", [itineraryId]);
  if (items.length === 0) return;

  const nextPosition = new Map();
  const values = [];
  const tuples = items.map((item) => {
    const position = nextPosition.get(item.dayNumber) ?? 0;
    nextPosition.set(item.dayNumber, position + 1);
    const start = values.length;
    values.push(
      itineraryId,
      item.listingId ?? null,
      item.dayNumber,
      position,
      item.title,
      item.note ?? null,
      item.startTime ?? null,
      item.durationMinutes ?? null,
      item.estimatedCostIdr ?? null,
    );
    return `(${Array.from({ length: 9 }, (_, i) => `$${start + i + 1}`).join(", ")})`;
  });

  await tx.query(
    `INSERT INTO itinerary_items
       (itinerary_id, listing_id, day_number, position, title, note, start_time,
        duration_minutes, estimated_cost_idr)
     VALUES ${tuples.join(", ")}`,
    values,
  );
}

/** Builds the contract's Itinerary for whoever holds `token`. */
export async function readItinerary(db, token) {
  const row = await findItinerary(db, token);
  const { rows: itemRows } = await db.query(
    `SELECT id, listing_id, day_number, title, note, to_char(start_time, 'HH24:MI') AS start_time,
       duration_minutes, estimated_cost_idr
     FROM itinerary_items WHERE itinerary_id = $1 ORDER BY day_number, position`,
    [row.id],
  );
  const { rows: listingRows } = await db.query(
    `SELECT ${SUMMARY_COLUMNS} FROM listings
     WHERE is_published AND id IN (SELECT listing_id FROM itinerary_items WHERE itinerary_id = $1)`,
    [row.id],
  );
  const listings = new Map(listingRows.map((listing) => [listing.id, toListingSummary(listing)]));

  return {
    access: row.can_edit ? "edit" : "view",
    viewToken: row.can_edit ? deriveViewToken(token) : null,
    title: row.title,
    source: row.source,
    startDate: row.start_date,
    dayCount: row.day_count,
    travelers: row.travelers,
    budgetIdr: row.budget_idr,
    estimatedTotalIdr: itemRows.reduce((sum, item) => sum + (item.estimated_cost_idr ?? 0), 0),
    items: itemRows.map((item) => ({
      id: item.id,
      dayNumber: item.day_number,
      listing: listings.get(item.listing_id) ?? null,
      title: item.title,
      note: item.note,
      startTime: item.start_time,
      durationMinutes: item.duration_minutes,
      estimatedCostIdr: item.estimated_cost_idr,
    })),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
