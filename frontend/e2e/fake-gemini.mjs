import { createServer } from "node:http";

/**
 * Stands in for the Gemini Interactions API. Plans the first two listings it is given,
 * or fails when the traveler's notes contain "FAIL".
 */
createServer(async (req, res) => {
  const reply = (status, body) =>
    res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));

  // Playwright polls this to see when the server is ready.
  if (req.method === "GET") return reply(200, {});

  let text = "";
  for await (const chunk of req) text += chunk;
  const { trip, listings } = JSON.parse(JSON.parse(text).input);
  if (trip.travelerNotes?.includes("FAIL")) {
    return reply(400, { error: { code: 400, message: "fake failure" } });
  }

  const plan = {
    title: `Plan for ${trip.province} in ${trip.language}`,
    stops: listings.slice(0, 2).map(({ ref }, i) => ({
      day: i + 1,
      ref,
      startTime: "09:00",
      note: "<b>Go</b> early.",
    })),
  };
  return reply(200, {
    id: "fake",
    status: "completed",
    steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(plan) }] }],
    usage: { total_input_tokens: 1, total_output_tokens: 1 },
  });
}).listen(Number(process.env.PORT), "127.0.0.1");
