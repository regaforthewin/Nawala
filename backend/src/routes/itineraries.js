import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { dataRoute, HttpError, validate } from "../errors.js";
import { generateItinerary } from "../generation.js";
import {
  findEditableItinerary,
  insertItinerary,
  readItinerary,
  replaceItems,
} from "../itineraries.js";
import { estimateCostIdr, MAX_IDR } from "../pricing.js";

const int = (min, max) =>
  z
    .number({ error: "Must be a number" })
    .int("Must be a whole number")
    .min(min, `Must be at least ${min}`)
    .max(max, `Must be at most ${max}`);

const text = (max) =>
  z
    .string({ error: "Must be text" })
    .trim()
    .min(1, "Must not be empty")
    .max(max, `Must be at most ${max} characters`)
    // PostgreSQL text cannot hold a NUL character.
    .refine((value) => !value.includes("\0"), "Contains an invalid character");

/** Trip settings shared by manual and AI-generated itineraries. */
const tripFields = {
  startDate: z.iso.date("Must be a date like 2027-01-31").nullable().optional(),
  travelers: int(1, 20),
  budgetIdr: int(0, MAX_IDR).nullable().optional(),
};

const fields = { title: text(120), dayCount: int(1, 14), ...tripFields };
const createBody = z.strictObject({ ...fields, travelers: fields.travelers.default(1) });
const generateBody = z.strictObject({
  ...tripFields,
  province: text(100),
  dayCount: int(1, 7),
  travelers: tripFields.travelers.default(1),
  interests: z.array(text(50)).max(10, "Must have at most 10 interests").default([]),
  notes: text(500).nullable().optional(),
  language: z.enum(["en", "id"]).default("en"),
});
const patchBody = z
  .strictObject(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Provide at least one field to change");

const itemsBody = z.strictObject({
  items: z
    .array(
      z
        .strictObject({
          dayNumber: int(1, 14),
          listingId: z.uuid("Must be a listing id").nullable().optional(),
          title: text(160).optional(),
          note: text(1000).nullable().optional(),
          startTime: z
            .string()
            .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Must be a time like 09:30")
            .nullable()
            .optional(),
          durationMinutes: int(1, 1440).nullable().optional(),
          estimatedCostIdr: int(0, MAX_IDR).nullable().optional(),
        })
        .refine((item) => item.listingId || item.title, {
          path: ["title"],
          message: "Required for a custom stop",
        }),
    )
    .max(100, "Must have at most 100 items"),
});

const PATCH_COLUMNS = {
  title: "title",
  dayCount: "day_count",
  startDate: "start_date",
  travelers: "travelers",
  budgetIdr: "budget_idr",
};

const invalid = (field, message) => new HttpError(400, "Validation failed", [{ field, message }]);

/** Checks items against the trip and listings, and fills in omitted fields from the listing. */
async function resolveItems(tx, items, trip) {
  const ids = [...new Set(items.flatMap((item) => item.listingId ?? []))];
  const { rows } = await tx.query(
    `SELECT id, name, duration_minutes, price_min_idr, price_max_idr, price_unit
     FROM listings WHERE is_published AND id = ANY($1::uuid[])`,
    [ids],
  );
  const listings = new Map(rows.map((row) => [row.id, row]));

  return items.map((item, index) => {
    if (item.dayNumber > trip.day_count) {
      throw invalid(`items.${index}.dayNumber`, `Must be at most ${trip.day_count}`);
    }
    // PostgreSQL returns lower-case ids; UUIDs from clients may be upper-case.
    const listingId = item.listingId?.toLowerCase();
    if (!listingId) return item;

    const listing = listings.get(listingId);
    if (!listing) throw invalid(`items.${index}.listingId`, "Unknown listing");
    // Only omitted fields are filled in: an explicit null means "unknown".
    return {
      title: listing.name,
      durationMinutes: listing.duration_minutes,
      estimatedCostIdr: estimateCostIdr(listing, trip.travelers),
      ...item,
      listingId,
    };
  });
}

/** Limits requests per client address per hour. */
function hourlyLimit(limit, message) {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: message });
    },
  });
}

export function itinerariesRouter(db, { planner, aiDailyLimit }) {
  const router = Router();
  const route = dataRoute(db);

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // There are no accounts, so this is what stops a script filling the database. It is
  // generous because everyone on a campus network can share one address.
  const createLimit = hourlyLimit(100, "Too many itineraries created. Try again later.");
  const generateLimit = hourlyLimit(20, "Too many AI plans requested. Try again later.");

  router.post(
    "/",
    createLimit,
    route(async (req, res) => {
      const body = validate(createBody, req.body);
      const { editToken } = await db.transaction((tx) =>
        insertItinerary(tx, { ...body, source: "manual" }),
      );
      res.status(201).json({ editToken, itinerary: await readItinerary(db, editToken) });
    }),
  );

  router.post(
    "/generate",
    // Checked before the limit, so a mistake in the form does not use up an attempt.
    route(async (req, res, next) => {
      if (!planner) throw new HttpError(503, "AI planning is not available");
      res.locals.trip = validate(generateBody, req.body);
      next();
    }),
    generateLimit,
    route(async (_req, res) => {
      const disconnected = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) disconnected.abort();
      });
      const editToken = await generateItinerary({
        db,
        planner,
        dailyLimit: aiDailyLimit,
        trip: res.locals.trip,
        signal: disconnected.signal,
      });
      res.status(201).json({ editToken, itinerary: await readItinerary(db, editToken) });
    }),
  );

  router.get(
    "/:token",
    route(async (req, res) => {
      res.json(await readItinerary(db, req.params.token));
    }),
  );

  router.patch(
    "/:token",
    route(async (req, res) => {
      const { token } = req.params;
      const itinerary = await db.transaction(async (tx) => {
        const row = await findEditableItinerary(tx, token);
        const body = validate(patchBody, req.body);

        if (body.dayCount < row.day_count) {
          const { rows } = await tx.query(
            "SELECT 1 FROM itinerary_items WHERE itinerary_id = $1 AND day_number > $2 LIMIT 1",
            [row.id, body.dayCount],
          );
          if (rows.length > 0) {
            throw new HttpError(409, "Move or remove the stops on the days you are dropping first");
          }
        }

        const entries = Object.entries(body);
        const updates = entries.map(([key], i) => `${PATCH_COLUMNS[key]} = $${i + 2}`);
        await tx.query(
          `UPDATE itineraries SET ${updates.join(", ")}, updated_at = now() WHERE id = $1`,
          [row.id, ...entries.map(([, value]) => value)],
        );
        return readItinerary(tx, token);
      });
      res.json(itinerary);
    }),
  );

  router.put(
    "/:token/items",
    route(async (req, res) => {
      const { token } = req.params;
      const itinerary = await db.transaction(async (tx) => {
        const row = await findEditableItinerary(tx, token);
        const { items } = validate(itemsBody, req.body);
        await replaceItems(tx, row.id, await resolveItems(tx, items, row));
        await tx.query("UPDATE itineraries SET updated_at = now() WHERE id = $1", [row.id]);
        return readItinerary(tx, token);
      });
      res.json(itinerary);
    }),
  );

  router.delete(
    "/:token",
    route(async (req, res) => {
      await db.transaction(async (tx) => {
        const row = await findEditableItinerary(tx, req.params.token);
        await tx.query("DELETE FROM itineraries WHERE id = $1", [row.id]);
      });
      res.status(204).end();
    }),
  );

  return router;
}
