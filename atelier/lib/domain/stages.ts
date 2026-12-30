import type { Stage } from "@/lib/languages";

export type StageEvent = {
  kind: "encounter" | "recognition" | "recall" | "production" | "spontaneous";
  outcome: "success" | "partial" | "failure" | null;
  createdAt: Date;
};

/** Thresholds are pedagogical judgement, not validated science. They live here so they can be argued with. */
export const STAGE_RULES = {
  recallDays: 2,
  productionDays: 2,
  internalizationDays: 4,
  internalizationSpanDays: 21,
};

/**
 * Derive the stage from the evidence.
 * - recognition: understood at least once when met
 * - recall: retrieved on two separate days (or produced once)
 * - production: used in a sentence of one's own on two separate days
 * - internalization: used unprompted on four separate days across at least three weeks
 * Two consecutive failures to retrieve or produce bring an item back to recognition.
 */
export function deriveStage(events: StageEvent[], dayOf: (d: Date) => string = (d) => d.toISOString().slice(0, 10)): Stage {
  const sorted = [...events].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const days = (...kinds: StageEvent["kind"][]) =>
    new Set(sorted.filter((e) => kinds.includes(e.kind) && e.outcome === "success").map((e) => dayOf(e.createdAt)));

  const active = sorted.filter((e) => e.kind === "recall" || e.kind === "production" || e.kind === "spontaneous");
  const lapsed = active.length >= 2 && active.slice(-2).every((e) => e.outcome === "failure");
  const understood = days("recognition", "recall", "production", "spontaneous").size > 0;
  if (!understood) return "untested";
  if (lapsed) return "recognition";

  const free = sorted.filter((e) => e.kind === "spontaneous" && e.outcome === "success");
  if (free.length && days("spontaneous").size >= STAGE_RULES.internalizationDays) {
    const span = (free.at(-1)!.createdAt.getTime() - free[0]!.createdAt.getTime()) / 86_400_000;
    if (span >= STAGE_RULES.internalizationSpanDays) return "internalization";
  }
  const produced = days("production", "spontaneous").size;
  if (produced >= STAGE_RULES.productionDays) return "production";
  if (produced >= 1 || days("recall").size >= STAGE_RULES.recallDays) return "recall";
  return "recognition";
}
