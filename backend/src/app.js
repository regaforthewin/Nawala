import cors from "cors";
import express from "express";
import { isDatabaseUnavailable } from "./db.js";
import { HttpError } from "./errors.js";
import { itinerariesRouter } from "./routes/itineraries.js";
import { listingsRouter } from "./routes/listings.js";

/**
 * Builds the API. `db` and `planner` may be null, in which case the routes that need
 * them return 503.
 */
export function createApp({
  db,
  frontendUrl,
  trustProxy = false,
  planner = null,
  aiDailyLimit = 100,
}) {
  const app = express();
  app.set("trust proxy", trustProxy);
  app.disable("x-powered-by");
  app.use(cors({ origin: frontendUrl, exposedHeaders: ["Retry-After"] }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api", listingsRouter(db));
  app.use("/api/itineraries", itinerariesRouter(db, { planner, aiDailyLimit }));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use(handleError);

  return app;
}

// Express identifies error handlers by their four-argument signature.
function handleError(err, _req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof HttpError) {
    if (err.retryAfter) res.set("Retry-After", String(err.retryAfter));
    res.status(err.status).json({
      error: err.message,
      ...(err.details && { details: err.details }),
    });
  } else if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "Malformed JSON" });
  } else if (err.type === "entity.too.large") {
    res.status(413).json({ error: "Request body too large" });
  } else if (err instanceof URIError) {
    res.status(400).json({ error: "Malformed URL" });
  } else if (isDatabaseUnavailable(err)) {
    console.error("Database unavailable:", err.message);
    res.status(503).json({ error: "Database unavailable" });
  } else {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
}
