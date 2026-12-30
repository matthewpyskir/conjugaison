import "server-only";
import { gte, sum } from "drizzle-orm";
import type { z } from "zod";
import { schema, type Db } from "@/lib/db";
import { anthropicProvider } from "./anthropic";
import { aiConfigured, costOf, modelFor, monthlyBudget, type AiTask } from "./config";
import { AiError } from "./provider";

export { AiError } from "./provider";

const monthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)); };

export async function aiStatus(db: Db) {
  const [row] = await db.select({ spent: sum(schema.aiCalls.costUsd) }).from(schema.aiCalls).where(gte(schema.aiCalls.createdAt, monthStart()));
  const spent = Number(row?.spent ?? 0), budget = monthlyBudget();
  return { configured: aiConfigured(), spent, budget, exhausted: spent >= budget };
}

/** The single route to a model: checks configuration and budget, records tokens and estimated cost, successful or not. */
export async function askStructured<T extends z.ZodType>(
  db: Db,
  request: { task: AiTask; system: string; input: string; schema: T; maxTokens?: number; effort?: "low" | "medium" | "high" },
) {
  const status = await aiStatus(db);
  if (!status.configured) throw new AiError("No AI key is configured.");
  if (status.exhausted) throw new AiError(`This month's AI budget of $${status.budget.toFixed(2)} is spent. Raise AI_MONTHLY_BUDGET_USD to continue.`);
  const provider = anthropicProvider;
  const model = modelFor(request.task);
  const log = (v: { model: string; inputTokens: number; outputTokens: number; status: "ok" | "error"; error?: string }) =>
    db.insert(schema.aiCalls).values({ task: request.task, provider: provider.name, costUsd: costOf(v.model, v.inputTokens, v.outputTokens), ...v });
  try {
    const answer = await provider.structured({ model, system: request.system, input: request.input, schema: request.schema, maxTokens: request.maxTokens ?? 16_000, effort: request.effort ?? "medium" });
    await log({ model: answer.model, inputTokens: answer.inputTokens, outputTokens: answer.outputTokens, status: "ok" });
    return answer;
  } catch (e) {
    const usage = e instanceof AiError ? e.usage : undefined;
    await log({ model, inputTokens: usage?.inputTokens ?? 0, outputTokens: usage?.outputTokens ?? 0, status: "error", error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}
