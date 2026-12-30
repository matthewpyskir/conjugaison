import "server-only";
import { and, avg, count, eq, gte, isNotNull, sum } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import type { Lang, Skill } from "@/lib/languages";
import { reviewSuccess } from "./lexicon";
import { listSamples } from "./samples";

/** Plain statements of what has been recorded over ninety days. Deliberately not converted into a level. */
export async function skillEvidence(db: Db, language: Lang): Promise<Partial<Record<Skill, string>>> {
  const since = new Date(Date.now() - 90 * 86_400_000);
  const { activities: a, observations: o } = schema;
  const [time, understood, success, samples, drills, notes] = await Promise.all([
    db.select({ skill: a.skill, minutes: sum(a.minutes) }).from(a).where(and(eq(a.language, language), gte(a.createdAt, since))).groupBy(a.skill),
    db.select({ skill: a.skill, mean: avg(a.comprehension), n: count() }).from(a).where(and(eq(a.language, language), isNotNull(a.comprehension), gte(a.createdAt, since))).groupBy(a.skill),
    reviewSuccess(db, since),
    listSamples(db, language, 50),
    db.select({ difficulty: o.difficulty, n: count() }).from(o).where(and(eq(o.language, language), eq(o.sourceType, "contrast"), eq(o.dismissed, false), gte(o.createdAt, since))).groupBy(o.difficulty),
    db.select({ skill: o.skill, n: count() }).from(o).where(and(eq(o.language, language), eq(o.difficulty, true), eq(o.dismissed, false), gte(o.createdAt, since))).groupBy(o.skill),
  ]);
  const minutes = (s: Skill) => Math.round(Number(time.find((t) => t.skill === s)?.minutes ?? 0));
  const out: Partial<Record<Skill, string>> = {};
  for (const s of ["listening", "reading"] as const) {
    const u = understood.find((x) => x.skill === s);
    if (minutes(s)) out[s] = `${minutes(s)} minutes logged${u ? `; followed ${Math.round(Number(u.mean))}% on average by your own estimate (${u.n} ${u.n === 1 ? "session" : "sessions"})` : ""}`;
  }
  const speech = notes.find((n) => n.skill === "speaking")?.n;
  if (minutes("speaking") || speech) out.speaking = [minutes("speaking") && `${minutes("speaking")} minutes logged`, speech && `${speech} ${speech === 1 ? "gap" : "gaps"} noted in conversation`].filter(Boolean).join("; ");
  if (minutes("pronunciation")) out.pronunciation = `${minutes("pronunciation")} minutes of shadowing logged; quality is not measured`;
  const latest = samples[0];
  if (latest) out.writing = `${samples.length} ${samples.length === 1 ? "text" : "texts"}; the latest at ${latest.metrics.wordsPerMinute ?? "–"} words a minute${latest.metrics.lexicalDiversity !== null ? `, lexical diversity ${latest.metrics.lexicalDiversity.toFixed(2)}` : ""}`;
  const v = success[language];
  if (v.producedOf || v.understoodOf) out.active_vocabulary = `Produced ${v.produced} of ${v.producedOf} when prompted; understood ${v.understood} of ${v.understoodOf}`;
  const right = drills.find((d) => !d.difficulty)?.n ?? 0, wrong = drills.find((d) => d.difficulty)?.n ?? 0;
  if (right + wrong) out.grammatical_spontaneity = `${right} of ${right + wrong} contrastive items right (choosing, not speaking)`;
  const reg = notes.find((n) => n.skill === "register")?.n;
  if (reg) out.register = `${reg} ${reg === 1 ? "difficulty" : "difficulties"} noted`;
  return out;
}
