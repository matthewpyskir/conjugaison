import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import { latestAssessments, patterns } from "@/lib/data/evidence";
import { CATEGORY_LABEL, langName, LANGUAGES, SKILL_LABEL, type Lang } from "@/lib/languages";

const LIMIT = 2500;

/**
 * What a model is told about the learner: a digest of a few hundred words, never the raw history.
 * Strongest recurring patterns first, then expressions waiting to be used.
 */
export async function learnerBrief(db: Db, language: Lang): Promise<string> {
  const [levels, found, waiting] = await Promise.all([
    latestAssessments(db, language),
    patterns(db, { language, limit: 8 }),
    db.select({ term: schema.lexiconItems.term }).from(schema.lexiconItems)
      .where(and(eq(schema.lexiconItems.language, language), eq(schema.lexiconItems.archived, false), inArray(schema.lexiconItems.stage, ["recognition", "recall"])))
      .orderBy(desc(schema.lexiconItems.updatedAt)).limit(12),
  ]);
  const lines = [
    `Target variety: ${LANGUAGES[language].model}. Objective: ${LANGUAGES[language].objective}`,
    levels.length ? `Self-assessed, unverified: ${levels.map((l) => `${SKILL_LABEL[l.skill].toLowerCase()} ${l.level}`).join("; ")}.` : "",
    found.length ? "Recurring difficulties on record:" : "",
    ...found.map((p) => `- ${p.pattern} (${CATEGORY_LABEL[p.category].toLowerCase()}${p.interferenceFrom ? `, from ${langName(p.interferenceFrom)}` : ""}), ${p.count}×`),
    waiting.length ? `Expressions understood but not yet used actively: ${waiting.map((w) => w.term).join("; ")}.` : "",
  ];
  return lines.filter(Boolean).join("\n").slice(0, LIMIT);
}
