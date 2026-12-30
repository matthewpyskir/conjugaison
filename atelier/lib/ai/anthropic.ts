import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { AiError, type AiProvider, type StructuredRequest } from "./provider";

export const anthropicProvider: AiProvider = {
  name: "anthropic",
  async structured<T extends z.ZodType>(r: StructuredRequest<T>) {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 120_000, maxRetries: 1 });
    let message;
    try {
      // `fallbacks: "default"` lets another Claude model answer if a safety classifier wrongly declines a request.
      message = await client.beta.messages.create({
        model: r.model,
        max_tokens: r.maxTokens,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: r.system,
        messages: [{ role: "user", content: r.input }],
        output_config: { effort: r.effort, format: zodOutputFormat(r.schema) },
      });
    } catch (e) {
      throw new AiError(explain(e));
    }
    const usage = {
      inputTokens: message.usage.input_tokens + (message.usage.cache_creation_input_tokens ?? 0) + (message.usage.cache_read_input_tokens ?? 0),
      outputTokens: message.usage.output_tokens,
    };
    if (message.stop_reason === "refusal") throw new AiError("The model declined this request. Rephrasing it usually helps.", usage);
    if (message.stop_reason === "max_tokens") throw new AiError("The answer was cut off. Try a shorter passage.", usage);
    if (message.stop_reason !== "end_turn") throw new AiError("The model returned an unusable answer. Try again.", usage);
    const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    let json: unknown;
    try { json = JSON.parse(text); } catch { throw new AiError("The model returned an unreadable answer. Try again.", usage); }
    const parsed = r.schema.safeParse(json);
    if (!parsed.success) throw new AiError("The model's answer was missing required parts. Try again.", usage);
    return { data: parsed.data, model: message.model, ...usage };
  },
};

function explain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return "The API key was rejected. Check ANTHROPIC_API_KEY.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This API key may not use the configured model.";
  if (e instanceof Anthropic.NotFoundError) return "The configured model does not exist. Check AI_MODEL.";
  if (e instanceof Anthropic.RateLimitError) return "The AI service is limiting requests. Wait a minute and try again.";
  if (e instanceof Anthropic.APIConnectionError) return "The AI service could not be reached. Check the connection and try again.";
  if (e instanceof Anthropic.BadRequestError) return `The AI service rejected the request: ${e.message.slice(0, 200)}`;
  if (e instanceof Anthropic.APIError) return "The AI service had a problem. Try again shortly.";
  return "The AI request failed unexpectedly.";
}
