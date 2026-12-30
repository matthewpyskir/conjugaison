import "server-only";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import type { Lang, Skill } from "@/lib/languages";
import { addDays } from "@/lib/domain/dates";
import { buildPlan, type PlanBlock } from "@/lib/domain/planner";
import { difficultyCounts } from "./evidence";
import { reviewQueue } from "./lexicon";
import { today, type Settings } from "./core";

const { activities: a, plans } = schema;

export async function minutesSince(db: Db, from: string, before?: string) {
  return db.select({ language: a.language, skill: a.skill, day: a.day, minutes: sql<number>`sum(${a.minutes})`.mapWith(Number) }).from(a)
    .where(and(gte(a.day, from), before ? lt(a.day, before) : undefined)).groupBy(a.language, a.skill, a.day);
}

export async function recentActivities(db: Db, f: { language?: Lang; limit?: number; type?: string } = {}) {
  return db.select().from(a).where(and(f.language ? eq(a.language, f.language) : undefined, f.type ? eq(a.type, f.type) : undefined)).orderBy(desc(a.createdAt)).limit(f.limit ?? 20);
}

/** Time measured by the app itself. Short stretches accumulate as fractions of a minute. */
export async function logTimed(db: Pick<Db, "insert">, v: { language: Lang; skill: Skill; type: string; seconds: number; title?: string; day: string }) {
  if (v.seconds < 1) return;
  await db.insert(a).values({ language: v.language, skill: v.skill, type: v.type, minutes: Math.round((v.seconds / 60) * 100) / 100, title: v.title ?? "", origin: "timed", day: v.day });
}

export async function composePlan(db: Db, settings: Settings, minutes: number): Promise<PlanBlock[]> {
  const day = today(settings);
  const from = addDays(day, -28);
  const [spent, difficulties, queue, past] = await Promise.all([
    minutesSince(db, from, day),
    difficultyCounts(db, new Date(Date.now() - 28 * 86_400_000)),
    reviewQueue(db, settings),
    db.select().from(plans).where(and(gte(plans.day, from), lt(plans.day, day))).orderBy(plans.day),
  ]);
  const recentByLang: Partial<Record<Lang, number>> = {};
  const recentBySkill: Partial<Record<Lang, Partial<Record<Skill, number>>>> = {};
  for (const r of spent) {
    recentByLang[r.language] = (recentByLang[r.language] ?? 0) + r.minutes;
    const skills = (recentBySkill[r.language] ??= {});
    skills[r.skill] = (skills[r.skill] ?? 0) + r.minutes;
  }
  const lastPlanned: Record<string, string> = {};
  for (const p of past) for (const b of p.blocks) if (b.language) lastPlanned[`${b.language}:${b.activity}`] = p.day;
  return buildPlan({ day, minutes, priorities: settings.priorities, recentByLang, recentBySkill, lastPlanned, due: queue.total, difficulties, preferences: settings.preferences });
}

/** Today's programme, composed on the first visit of the day and then kept. */
export async function todaysPlan(db: Db, settings: Settings) {
  const day = today(settings);
  const [existing] = await db.select().from(plans).where(eq(plans.day, day));
  if (existing) return existing;
  const blocks = await composePlan(db, settings, settings.dailyMinutes);
  await db.insert(plans).values({ day, minutes: settings.dailyMinutes, blocks }).onConflictDoNothing();
  const [row] = await db.select().from(plans).where(eq(plans.day, day));
  return row!;
}
