import "server-only";

/** Every kind of AI work the app does. Each can be sent to a different model. */
export const AI_TASKS = ["expression"] as const;
export type AiTask = (typeof AI_TASKS)[number];

/** US dollars per million tokens, input and output. Used for the spending estimate, not for billing. */
const PRICES: Record<string, [number, number]> = {
  "claude-fable-5-2": [8, 40],
  "claude-opus-5-6": [4, 20],
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-6": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
/** An unlisted model is assumed to be expensive, so the cap errs on the safe side. */
const UNKNOWN: [number, number] = [10, 50];

export const DEFAULT_MODEL = "claude-opus-5-6";
export const modelFor = (task: AiTask) => process.env[`AI_MODEL_${task.toUpperCase()}`] || process.env.AI_MODEL || DEFAULT_MODEL;
export const costOf = (model: string, input: number, output: number) => {
  const [i, o] = PRICES[model] ?? UNKNOWN;
  return (input * i + output * o) / 1_000_000;
};
export const monthlyBudget = () => {
  const n = Number(process.env.AI_MONTHLY_BUDGET_USD ?? 10);
  return Number.isFinite(n) && n >= 0 ? n : 10;
};
export const aiConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);
