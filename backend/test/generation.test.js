import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { seed } from "../db/seed.js";
import { createGeminiPlanner } from "../src/gemini.js";
import { openTestDatabase, startApi } from "./helpers.js";

const URL_PATH = "/api/itineraries/generate";
let db;
before(async () => {
  db = await openTestDatabase();
  await seed(db);
});
after(() => db.close());

/** Runs `fn` against an API whose planner returns `answer(request)`. */
async function withPlanner(answer, fn, options = {}) {
  const calls = [];
  const planner = {
    model: "fake",
    async generate(request) {
      calls.push(request);
      const plan = await answer(request);
      return {
        text: typeof plan === "string" ? plan : JSON.stringify(plan),
        inputTokens: 10,
        outputTokens: 5,
      };
    },
  };
  const api = await startApi(db, { planner, ...options });
  const generate = (json, extra) => api.request(URL_PATH, { method: "POST", json, ...extra });
  try {
    await fn({ api, generate, calls });
  } finally {
    await api.close();
  }
}

const refOf = (request, name) =>
  JSON.parse(request.input).listings.find((listing) => listing.name === name).ref;
const stop = (day, ref, startTime, note = "Note") => ({ day, ref, startTime, note });
const lastAttempt = async () =>
  (await db.query("SELECT * FROM ai_generations ORDER BY created_at DESC LIMIT 1")).rows[0];
const countTrips = async () =>
  (await db.query("SELECT count(*)::int AS n FROM itineraries")).rows[0].n;

const BALI = { province: "Bali", dayCount: 2, travelers: 2 };

test("saves a plan with costs from the database, sorted, without repeats", async () => {
  const answer = (request) => {
    const [tanahLot, stay] = ["Tanah Lot", "Bambu Indah"].map((n) => refOf(request, n));
    return {
      title: "Bali in two days",
      stops: [
        stop(2, stay, "20:00"),
        stop(1, stay, "20:00", ""),
        stop(1, tanahLot, "16:30"),
        stop(2, tanahLot, "09:00"),
      ],
    };
  };
  await withPlanner(answer, async ({ api, generate, calls }) => {
    const { status, body } = await generate({ ...BALI, notes: "We love temples", interests: ["culture"] });
    assert.equal(status, 201, JSON.stringify(body));
    assert.equal(body.itinerary.source, "ai");
    assert.equal(body.itinerary.title, "Bali in two days");
    assert.deepEqual(
      body.itinerary.items.map((i) => [i.dayNumber, i.startTime, i.title, i.estimatedCostIdr, i.note]),
      [
        [1, "16:30", "Tanah Lot", 105_000, "Note"],
        [1, "20:00", "Bambu Indah", 4_750_000, null],
        [2, "20:00", "Bambu Indah", 4_750_000, "Note"],
      ],
    );
    assert.deepEqual((await api.request(`/api/itineraries/${body.editToken}`)).body, body.itinerary);

    const input = JSON.parse(calls[0].input);
    assert.equal(input.trip.travelerNotes, "We love temples");
    assert.ok(input.listings.every((l) => !l.name.includes("Prambanan")), "only this province");
    assert.equal(calls[0].schema.properties.stops.items.properties.ref.enum.length, input.listings.length);

    const attempt = await lastAttempt();
    assert.equal(attempt.status, "succeeded");
    assert.equal(attempt.input_tokens, 10);
    assert.ok(attempt.itinerary_id);
  });
});

test("rejects unusable plans and saves nothing", async () => {
  const before = await countTrips();
  const good = { title: "T", stops: [stop(1, "L1", "09:00")] };
  for (const plan of [
    "not json",
    { ...good, title: " " },
    { ...good, stops: [] },
    { ...good, stops: [stop(1, "L999", "09:00")] },
    { ...good, stops: [stop(3, "L1", "09:00")] },
    { ...good, stops: [stop(1, "L1", "9am")] },
  ]) {
    await withPlanner(() => plan, async ({ generate }) => {
      const { status, body } = await generate(BALI);
      assert.equal(status, 502, JSON.stringify(plan));
      assert.deepEqual(Object.keys(body), ["error"]);
      assert.equal((await lastAttempt()).error_code, "invalid_plan");
    });
  }
  assert.equal(await countTrips(), before);
});

test("reports provider failures as 502", async () => {
  const fail = () => {
    throw new Error("quota");
  };
  await withPlanner(fail, async ({ generate }) => {
    assert.equal((await generate(BALI)).status, 502);
    assert.equal((await lastAttempt()).error_code, "provider");
  });
});

test("validates input before calling the model", async () => {
  await withPlanner(() => ({}), async ({ generate, calls }) => {
    for (const [json, field] of [
      [{ ...BALI, province: "Atlantis" }, "province"],
      [{ ...BALI, dayCount: 8 }, "dayCount"],
      [{ ...BALI, language: "fr" }, "language"],
      [{ ...BALI, notes: "a".repeat(501) }, "notes"],
      [{ ...BALI, interests: Array(11).fill("beach") }, "interests"],
      [{ ...BALI, title: "Mine" }, "title"],
    ]) {
      const { status, body } = await generate(json);
      assert.equal(status, 400, field);
      assert.equal(body.details[0].field, field);
    }
    assert.equal(calls.length, 0);
  });
});

test("returns 503 without a planner", async () => {
  const api = await startApi(db);
  try {
    assert.equal((await api.request(URL_PATH, { method: "POST", json: BALI })).status, 503);
  } finally {
    await api.close();
  }
});

test("enforces the daily limit across simultaneous requests", async () => {
  const { rows } = await db.query("SELECT count(*)::int AS n FROM ai_generations");
  const answer = () => ({ title: "T", stops: [stop(1, "L1", "09:00")] });
  await withPlanner(
    answer,
    async ({ generate, calls }) => {
      const results = await Promise.all(Array.from({ length: 5 }, () => generate(BALI)));
      assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 429, 429, 429]);
      assert.equal(calls.length, 2);
      const retryAfter = Number(results.find((r) => r.status === 429).headers.get("retry-after"));
      assert.ok(retryAfter > 0 && retryAfter <= 86_400);
    },
    { aiDailyLimit: rows[0].n + 2 },
  );
});

test("limits each client, without counting invalid requests", async () => {
  const answer = () => ({ title: "T", stops: [stop(1, "L1", "09:00")] });
  await withPlanner(
    answer,
    async ({ generate }) => {
      for (let i = 0; i < 25; i++) assert.equal((await generate({})).status, 400);
      for (let i = 0; i < 20; i++) assert.equal((await generate(BALI)).status, 201);
      assert.equal((await generate(BALI)).status, 429);
    },
    { aiDailyLimit: 1000 },
  );
});

test("stops and saves nothing when the client disconnects", async () => {
  const before = await countTrips();
  const client = new AbortController();
  let aborted;
  const answer = ({ signal }) => {
    aborted = once(signal, "abort");
    client.abort();
    return aborted.then(() => signal.throwIfAborted());
  };
  await withPlanner(answer, async ({ generate }) => {
    await assert.rejects(generate(BALI, { signal: client.signal }), { name: "AbortError" });
    await aborted;
    for (let i = 0; i < 50 && (await lastAttempt()).status === "pending"; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert.equal((await lastAttempt()).error_code, "client_closed");
  });
  assert.equal(await countTrips(), before);
});

/** Runs the real SDK against a local stand-in for the Gemini API. */
async function withFakeGemini(respond, fn) {
  const requests = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    requests.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
    const { status = 200, json } = respond(requests.length);
    res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(json));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const planner = createGeminiPlanner({
    apiKey: "test-key",
    model: "gemini-test",
    baseUrl: `http://127.0.0.1:${server.address().port}`,
  });
  const generate = () =>
    planner.generate({ system: "S", input: "I", schema: { type: "object" }, signal: AbortSignal.timeout(20_000) });
  try {
    await fn({ generate, requests });
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

const completed = {
  id: "x",
  object: "interaction",
  status: "completed",
  steps: [{ type: "model_output", content: [{ type: "text", text: '{"ok":true}' }] }],
  usage: { total_input_tokens: 12, total_output_tokens: 3 },
};

test("Gemini client sends the documented request and reads the answer", async () => {
  await withFakeGemini(() => ({ json: completed }), async ({ generate, requests }) => {
    assert.deepEqual(await generate(), { text: '{"ok":true}', inputTokens: 12, outputTokens: 3 });
    const [{ url, headers, body }] = requests;
    assert.match(url, /\/interactions(\?|$)/);
    assert.ok(!url.includes("test-key"), "the key must not be in the URL");
    assert.equal(headers["x-goog-api-key"], "test-key");
    assert.equal(body.store, false);
    assert.equal(body.model, "gemini-test");
    assert.equal(body.system_instruction, "S");
    assert.deepEqual(body.response_format, {
      type: "text",
      mime_type: "application/json",
      schema: { type: "object" },
    });
  });
});

test("Gemini client retries once, then fails", async () => {
  const error = { status: 503, json: { error: { code: 503, message: "overloaded" } } };
  await withFakeGemini((n) => (n === 1 ? error : { json: completed }), async ({ generate, requests }) => {
    assert.equal((await generate()).text, '{"ok":true}');
    assert.equal(requests.length, 2);
  });
  await withFakeGemini(() => error, async ({ generate, requests }) => {
    await assert.rejects(generate(), { status: 503 });
    assert.equal(requests.length, 2);
  });
});

test("Gemini client rejects a truncated answer", async () => {
  await withFakeGemini(() => ({ json: { ...completed, status: "incomplete" } }), async ({ generate }) => {
    await assert.rejects(generate(), /incomplete/);
  });
});
