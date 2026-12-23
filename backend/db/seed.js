import { listings } from "./seeds/listings.js";

const COLUMNS = [
  "slug", "type", "name", "summary", "description", "province", "city", "latitude",
  "longitude", "price_min_idr", "price_max_idr", "price_unit", "duration_minutes", "tags",
];

/**
 * Inserts the curated listings, updating existing ones by slug so their ids, and
 * the itineraries that use them, survive a reseed. Listings removed from the seed
 * file are left in the database.
 */
export async function seed(db) {
  const updates = COLUMNS.filter((c) => c !== "slug").map((c) => `${c} = EXCLUDED.${c}`);
  const sql = `INSERT INTO listings (${COLUMNS.join(", ")})
    VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(", ")})
    ON CONFLICT (slug) DO UPDATE SET ${updates.join(", ")}, updated_at = now()`;

  await db.transaction(async (tx) => {
    for (const item of listings) {
      const [priceMin, priceMax, priceUnit] = item.price ?? [null, null, null];
      await tx.query(sql, [
        item.slug, item.type, item.name, item.summary, item.description, item.province,
        item.city, item.at[0], item.at[1], priceMin, priceMax, priceUnit,
        item.minutes ?? null, item.tags,
      ]);
    }
  });
  return listings.length;
}
