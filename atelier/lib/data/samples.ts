import "server-only";
import { desc, eq, max } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import type { Lang } from "@/lib/languages";
import { BENCHMARK_INTERVAL_DAYS, TASKS } from "@/content/prompts";

const { samples: s } = schema;
export const listSamples = (db: Db, language?: Lang, limit = 200) => db.select().from(s).where(language ? eq(s.language, language) : undefined).orderBy(desc(s.createdAt)).limit(limit);

/** The benchmark that has waited longest, if any is due; otherwise the least recently used task. */
export async function nextTask(db: Db, language: Lang) {
  const rows = await db.select({ key: s.taskKey, last: max(s.createdAt) }).from(s).where(eq(s.language, language)).groupBy(s.taskKey);
  const last = new Map(rows.map((r) => [r.key, r.last!.getTime()]));
  const limit = Date.now() - BENCHMARK_INTERVAL_DAYS * 86_400_000;
  const byAge = [...TASKS].sort((x, y) => (last.get(x.key) ?? 0) - (last.get(y.key) ?? 0));
  return byAge.find((t) => t.benchmark && (last.get(t.key) ?? 0) < limit) ?? byAge.find((t) => !t.benchmark)!;
}
