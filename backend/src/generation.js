import { HttpError } from "./errors.js";
import { insertItinerary, replaceItems } from "./itineraries.js";
import { buildPlanRequest, parsePlan } from "./planning.js";

const DEADLINE_MS = 55_000;
const UTC_DAY_START = "date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'";

/** Records an attempt, or throws 429 once today's attempts are used up. */
async function reserveAttempt(db, model, dailyLimit) {
  return db.transaction(async (tx) => {
    // Without the lock, simultaneous requests could all see the last free slot.
    await tx.query("SELECT pg_advisory_xact_lock(7204512)");
    const { rows } = await tx.query(
      `SELECT count(*)::int AS used,
         ceil(extract(epoch FROM ${UTC_DAY_START} + interval '1 day' - now()))::int AS reset_seconds
       FROM ai_generations WHERE created_at >= ${UTC_DAY_START}`,
    );
    if (rows[0].used >= dailyLimit) {
      const error = new HttpError(429, "Today's AI plans are used up. Try again tomorrow.");
      error.retryAfter = Math.max(1, rows[0].reset_seconds);
      throw error;
    }
    const inserted = await tx.query(
      "INSERT INTO ai_generations (model) VALUES ($1) RETURNING id",
      [model],
    );
    return inserted.rows[0].id;
  });
}

/**
 * Generates and saves an itinerary, and returns its edit token. `signal` aborts when the
 * client goes away: nobody would receive the only link to the trip.
 */
export async function generateItinerary({ db, planner, dailyLimit, trip, signal }) {
  const { rows: listings } = await db.query(
    "SELECT * FROM listings WHERE is_published AND province = $1 ORDER BY slug",
    [trip.province],
  );
  if (listings.length === 0) {
    throw new HttpError(400, "Validation failed", [
      { field: "province", message: "Has no listings" },
    ]);
  }

  const attemptId = await reserveAttempt(db, planner.model, dailyLimit);
  let stage = "provider";
  let usage = {};
  try {
    const request = buildPlanRequest(trip, listings);
    const answer = await planner.generate({
      system: request.system,
      input: request.input,
      schema: request.schema,
      signal: AbortSignal.any([signal, AbortSignal.timeout(DEADLINE_MS)]),
    });
    usage = answer;

    stage = "invalid_plan";
    const plan = parsePlan(answer.text, { trip, refs: request.refs });

    stage = "save";
    signal.throwIfAborted();
    return await db.transaction(async (tx) => {
      const { id, editToken } = await insertItinerary(tx, {
        ...trip,
        title: plan.title,
        source: "ai",
      });
      await replaceItems(tx, id, plan.items);
      await tx.query(
        `UPDATE ai_generations SET status = 'succeeded', itinerary_id = $2, input_tokens = $3,
           output_tokens = $4, finished_at = now() WHERE id = $1`,
        [attemptId, id, usage.inputTokens, usage.outputTokens],
      );
      return editToken;
    });
  } catch (err) {
    const code = signal.aborted ? "client_closed" : stage;
    await db
      .query(
        `UPDATE ai_generations SET status = 'failed', error_code = $2, input_tokens = $3,
           output_tokens = $4, finished_at = now() WHERE id = $1`,
        [attemptId, code, usage.inputTokens ?? null, usage.outputTokens ?? null],
      )
      .catch((updateErr) => console.error("Could not record AI failure:", updateErr.message));

    if (code === "save") throw err;
    // The status and message only: the full error can hold the traveler's notes.
    console.error(`AI generation failed (${code}):`, err.status ?? "", describe(err));
    throw new HttpError(502, "The AI could not make a plan this time. Please try again.");
  }
}

function describe(err) {
  // Validation messages can quote the model's answer, so only name the kind of problem.
  if (err.name === "ZodError") return err.issues.map((i) => `${i.path.join(".")}: ${i.code}`).join(", ");
  if (err instanceof SyntaxError) return "answer was not valid JSON";
  return `${err.name}: ${String(err.message).slice(0, 300)}`;
}
