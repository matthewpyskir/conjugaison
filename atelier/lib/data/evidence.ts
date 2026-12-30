import "server-only";
import { and, count, desc, eq, gte, isNotNull, max, sql } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import type { Category, Lang, Skill, SourceLang } from "@/lib/languages";

const { observations: o, assessments: a } = schema;

export async function latestAssessments(db: Db, language?: Lang) {
  return db.selectDistinctOn([a.language, a.skill, a.basis]).from(a)
    .where(language ? eq(a.language, language) : undefined)
    .orderBy(a.language, a.skill, a.basis, desc(a.createdAt));
}

export type Pattern = { language: Lang; pattern: string; category: Category; interferenceFrom: SourceLang | null; count: number; last: Date; origins: string[] };

/** Recurring difficulties, most frequent first. */
export async function patterns(db: Db, f: { language?: Lang; interferenceOnly?: boolean; limit?: number } = {}): Promise<Pattern[]> {
  const rows = await db
    .select({ language: o.language, pattern: o.pattern, category: o.category, interferenceFrom: o.interferenceFrom, count: count(), last: max(o.createdAt), origins: sql<string[]>`array_agg(distinct ${o.origin})` })
    .from(o)
    .where(and(eq(o.dismissed, false), eq(o.difficulty, true), f.language ? eq(o.language, f.language) : undefined, f.interferenceOnly ? isNotNull(o.interferenceFrom) : undefined))
    .groupBy(o.language, o.pattern, o.category, o.interferenceFrom)
    .orderBy(desc(count()), desc(max(o.createdAt)))
    .limit(f.limit ?? 50);
  return rows.map((r) => ({ ...r, last: r.last! }));
}

export async function listObservations(db: Db, f: { language?: Lang; sourceType?: string; limit?: number } = {}) {
  return db.select().from(o)
    .where(and(eq(o.dismissed, false), eq(o.difficulty, true), f.language ? eq(o.language, f.language) : undefined, f.sourceType ? eq(o.sourceType, f.sourceType) : undefined))
    .orderBy(desc(o.createdAt)).limit(f.limit ?? 50);
}

export async function difficultyCounts(db: Db, since: Date) {
  const rows = await db.select({ language: o.language, skill: o.skill, n: count() }).from(o)
    .where(and(eq(o.dismissed, false), eq(o.difficulty, true), gte(o.createdAt, since))).groupBy(o.language, o.skill);
  const out: Partial<Record<Lang, Partial<Record<Skill, number>>>> = {};
  for (const r of rows) (out[r.language] ??= {})[r.skill] = r.n;
  return out;
}

/** Results of contrastive drills per pattern: attempts and successes, for choosing what to ask next. */
export async function drillRecord(db: Db, language: Lang) {
  return db.select({ pattern: o.pattern, attempts: count(), misses: sql<number>`count(*) filter (where ${o.difficulty})`.mapWith(Number), last: max(o.createdAt) })
    .from(o).where(and(eq(o.language, language), eq(o.sourceType, "contrast"), eq(o.dismissed, false))).groupBy(o.pattern);
}
