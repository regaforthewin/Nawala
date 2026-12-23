import { GoogleGenAI } from "@google/genai";

const ATTEMPT_TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 8192;

/**
 * A planner turns instructions and a JSON Schema into JSON text:
 *   generate({ system, input, schema, signal }) -> { text, inputTokens, outputTokens }
 * Tests replace it with a fake.
 */
export function createGeminiPlanner({ apiKey, model, baseUrl }) {
  const client = new GoogleGenAI({ apiKey, ...(baseUrl && { httpOptions: { baseUrl } }) });

  return {
    model,
    async generate({ system, input, schema, signal }) {
      const interaction = await client.interactions.create(
        {
          model,
          system_instruction: system,
          input,
          response_format: { type: "text", mime_type: "application/json", schema },
          generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS, thinking_level: "low" },
          // Google keeps interactions by default. Travelers' notes should not be kept.
          store: false,
        },
        { timeout: ATTEMPT_TIMEOUT_MS, maxRetries: 1, signal },
      );

      if (interaction.status !== "completed") {
        throw new Error(`Gemini interaction ended as ${interaction.status}`);
      }
      return {
        text: interaction.output_text ?? "",
        inputTokens: interaction.usage?.total_input_tokens ?? null,
        outputTokens: interaction.usage?.total_output_tokens ?? null,
      };
    },
  };
}
