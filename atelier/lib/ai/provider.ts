import type { z } from "zod";

export type StructuredRequest<T extends z.ZodType> = {
  model: string;
  /** Stable instructions first: identical prefixes are cheaper to repeat. */
  system: string;
  input: string;
  schema: T;
  maxTokens: number;
  effort: "low" | "medium" | "high";
};
export type StructuredResponse<T> = { data: T; model: string; inputTokens: number; outputTokens: number };

/** Implement this interface to add another AI company or a local model. Nothing outside lib/ai knows which one is in use. */
export interface AiProvider {
  name: string;
  structured<T extends z.ZodType>(request: StructuredRequest<T>): Promise<StructuredResponse<z.infer<T>>>;
}

/** An error whose message is fit to show on screen. Token counts are kept because failed calls can still be billed. */
export class AiError extends Error {
  constructor(message: string, readonly usage?: { inputTokens: number; outputTokens: number }) {
    super(message);
    this.name = "AiError";
  }
}
