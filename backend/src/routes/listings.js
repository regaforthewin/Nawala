import { Router } from "express";
import { z } from "zod";
import { HttpError, validate } from "../errors.js";

export const LISTING_TYPES = ["destination", "stay", "food", "activity"];
const MAX_INT = 2_147_483_647;

const queryInt = (min, max) =>
  z
    .string()
    .regex(/^\d{1,10}$/, "Must be a whole number")
    .transform(Number)
    .pipe(
      z
        .number()
        .min(min, `Must be at least ${min}`)
        .max(max, `Must be at most ${max}`),
    );

const listQuery = z.strictObject({
  q: z.string().trim().min(1).max(100).optional(),
  type: z.enum(LISTING_TYPES).optional(),
  province: z.string().min(1).max(100).optional(),
  tag: z.string().min(1).max(50).optional(),
  maxPriceIdr: queryInt(0, MAX_INT).optional(),
  page: queryInt(1, 1_000_000).default(1),
  pageSize: queryInt(1, 50).default(12),
});

const SUMMARY_COLUMNS = `id, slug, type, name, summary, province, city, price_min_idr,
  price_max_idr, price_unit, duration_minutes, tags, image_url, image_credit`;

export function toListingSummary(row) {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    name: row.name,
    summary: row.summary,
    province: row.province,
    city: row.city,
    price:
      row.price_unit === null
        ? null
        : { minIdr: row.price_min_idr, maxIdr: row.price_max_idr, unit: row.price_unit },
    durationMinutes: row.duration_minutes,
    tags: row.tags,
    imageUrl: row.image_url,
    imageCredit: row.image_credit,
  };
}

function toListing(row) {
  return {
    ...toListingSummary(row),
    description: row.description,
    latitude: row.latitude,
    longitude: row.longitude,
    sourceUrl: row.source_url,
    updatedAt: row.updated_at.toISOString(),
  };
}

function buildFilter({ q, type, province, tag, maxPriceIdr }) {
  const conditions = ["is_published"];
  const params = [];
  const add = (value, condition) => {
    params.push(value);
    conditions.push(condition(`$${params.length}`));
  };

  if (q !== undefined) {
    // Escape LIKE wildcards so "100%" is matched literally.
    add(`%${q.replace(/[\\%_]/g, "\\$&")}%`, (p) =>
      `(name ILIKE ${p} OR summary ILIKE ${p} OR city ILIKE ${p} OR province ILIKE ${p})`,
    );
  }
  if (type !== undefined) add(type, (p) => `type = ${p}`);
  if (province !== undefined) add(province, (p) => `province = ${p}`);
  if (tag !== undefined) add([tag], (p) => `tags @> ${p}::text[]`);
  if (maxPriceIdr !== undefined) add(maxPriceIdr, (p) => `price_min_idr <= ${p}`);

  return { where: conditions.join(" AND "), params };
}

export function listingsRouter(db) {
  const router = Router();

  // Express 4 does not forward rejected promises to the error handler itself.
  const route = (handler) => async (req, res, next) => {
    try {
      if (!db) throw new HttpError(503, "Database unavailable");
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  };

  router.get(
    "/listings",
    route(async (req, res) => {
      const { page, pageSize, ...filters } = validate(listQuery, req.query);
      const { where, params } = buildFilter(filters);

      const [count, list] = await Promise.all([
        db.query(`SELECT count(*)::int AS total FROM listings WHERE ${where}`, params),
        db.query(
          `SELECT ${SUMMARY_COLUMNS} FROM listings WHERE ${where}
           ORDER BY name, id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, pageSize, (page - 1) * pageSize],
        ),
      ]);

      res.json({
        items: list.rows.map(toListingSummary),
        page,
        pageSize,
        total: count.rows[0].total,
      });
    }),
  );

  router.get(
    "/listings/:slug",
    route(async (req, res) => {
      const { rows } = await db.query(
        `SELECT ${SUMMARY_COLUMNS}, description, latitude, longitude, source_url, updated_at
         FROM listings WHERE slug = $1 AND is_published`,
        [req.params.slug],
      );
      if (rows.length === 0) throw new HttpError(404, "Listing not found");
      res.json(toListing(rows[0]));
    }),
  );

  router.get(
    "/listing-filters",
    route(async (_req, res) => {
      const { rows } = await db.query(`
        SELECT
          ARRAY(SELECT DISTINCT type FROM listings WHERE is_published ORDER BY 1) AS types,
          ARRAY(SELECT DISTINCT province FROM listings WHERE is_published ORDER BY 1) AS provinces,
          ARRAY(SELECT DISTINCT unnest(tags) FROM listings WHERE is_published ORDER BY 1) AS tags
      `);
      res.json(rows[0]);
    }),
  );

  return router;
}
