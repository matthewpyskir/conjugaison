"use server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ACTIVITIES, activity } from "@/lib/domain/planner";
import { composePlan } from "@/lib/data/time";
import { getSettings, today } from "@/lib/data/core";
import { BackupError, restoreAll } from "@/lib/data/backup";
import { activeTerms } from "@/lib/data/lexicon";
import { schema } from "@/lib/db";
import { isTimezone } from "@/lib/domain/dates";
import { findTerm, tokenise } from "@/lib/domain/text";
import { LANG_ORDER, LANGS, type Lang } from "@/lib/languages";
import { f, Refusal, run } from "./shared";

const timezone = z.string().max(100).refine(isTimezone, "That is not a known time zone.");

export async function rememberTimezone(tz: string) {
  return run(timezone, tz, async (v, db, settings) => {
    if (!settings.timezone) await db.update(schema.settings).set({ timezone: v }).where(eq(schema.settings.id, 1));
    return {};
  });
}

export async function saveSettings(input: FormData) {
  const weight = z.coerce.number("Priorities must be numbers.").min(0, "Priorities cannot be negative.").max(100, "Priorities cannot exceed 100.");
  const shape = {
    dailyMinutes: z.coerce.number().int().min(5).max(480), newPerDay: z.coerce.number().int("Use a whole number.").min(0).max(100, "At most 100 new expressions a day."), timezone,
    ...Object.fromEntries(LANGS.map((l) => [`priority_${l}`, weight])),
    ...Object.fromEntries(ACTIVITIES.map((a) => [`pref_${a.key}`, z.coerce.number().min(0).max(2)])),
  };
  return run(z.object(shape), input, async (raw, db) => {
    const v = raw as unknown as Record<string, number> & { timezone: unknown };
    const priorities = Object.fromEntries(LANGS.map((l) => [l, v[`priority_${l}`]!])) as Record<Lang, number>;
    if (LANG_ORDER.every((l) => priorities[l] === 0)) throw new Refusal("At least one language needs a priority above zero.");
    await db.update(schema.settings).set({
      dailyMinutes: v.dailyMinutes, newPerDay: v.newPerDay, timezone: String(v.timezone), priorities,
      preferences: Object.fromEntries(ACTIVITIES.map((a) => [a.key, v[`pref_${a.key}`]!])), updatedAt: new Date(),
    }).where(eq(schema.settings.id, 1));
    return { message: "Saved. The change applies when a plan is next composed." };
  });
}

/** Compose today again for a different length, keeping what is already done. */
export async function replan(minutes: number) {
  return run(z.number().int().min(5).max(480), minutes, async (total, db, settings) => {
    const day = today(settings);
    const [plan] = await db.select().from(schema.plans).where(eq(schema.plans.day, day));
    const done = plan?.blocks.filter((b) => b.status === "done") ?? [];
    const left = total - done.reduce((s, b) => s + b.minutes, 0);
    const taken = new Set(done.map((b) => b.id));
    const fresh = left >= 5 ? await composePlan(db, settings, left) : [];
    const blocks = [...done, ...fresh.map((b) => (taken.has(b.id) ? { ...b, id: `${b.id}-${crypto.randomUUID().slice(0, 8)}` } : b))];
    await db.insert(schema.plans).values({ day, minutes: total, blocks }).onConflictDoUpdate({ target: schema.plans.day, set: { minutes: total, blocks } });
    return {};
  });
}

export async function setBlock(input: { id: string; status: "open" | "done" | "skipped"; minutes?: number }) {
  return run(z.object({ id: f.id, status: z.enum(["open", "done", "skipped"]), minutes: f.minutes.optional() }), input, async (v, db, settings) => {
    const day = today(settings);
    await db.transaction(async (tx) => {
      const [plan] = await tx.select().from(schema.plans).where(eq(schema.plans.day, day)).for("update");
      const block = plan?.blocks.find((b) => b.id === v.id);
      if (!plan || !block) throw new Refusal("This plan is from an earlier day. Reload the page.");
      await tx.update(schema.plans).set({ blocks: plan.blocks.map((b) => (b.id === v.id ? { ...b, status: v.status } : b)) }).where(eq(schema.plans.day, day));
      if (block.timed || !block.language) return;
      await tx.delete(schema.activities).where(eq(schema.activities.planBlockId, block.id));
      if (v.status === "done") await tx.insert(schema.activities).values({ language: block.language, skill: activity(block.activity)!.skill, type: block.activity, minutes: v.minutes ?? block.minutes, title: block.label, origin: "self", day, planBlockId: block.id });
    });
    return {};
  });
}

const IMMERSION = { listening: "listen-wide", reading: "read-wide", speaking: "conversation" } as const;
export async function logImmersion(input: FormData) {
  return run(
    z.object({ language: f.lang, skill: z.enum(["listening", "reading", "speaking"]), title: f.required("What it was"), minutes: f.minutes, url: f.url, notes: f.optional(), day: f.day,
      comprehension: z.preprocess((v) => (v === "" || v === undefined || v === null ? null : v), z.coerce.number().int().min(0).max(100).nullable()) }),
    input,
    async (v, db, settings) => {
      if (v.day > today(settings)) throw new Refusal("The date is in the future.");
      await db.insert(schema.activities).values({ ...v, type: IMMERSION[v.skill], origin: "self" });
      return { message: "Recorded." };
    },
  );
}
export async function deleteActivity(id: string) {
  return run(f.id, id, async (v, db) => { await db.delete(schema.activities).where(eq(schema.activities.id, v)); return {}; });
}

export async function addAssessment(input: FormData) {
  return run(z.object({ language: f.lang, skill: f.skill, basis: z.enum(["self", "external"]), level: f.required("The level", 60), note: f.optional(500) }), input, async (v, db) => {
    await db.insert(schema.assessments).values(v);
    return { message: "Recorded. Earlier assessments are kept." };
  });
}
export async function addMilestone(input: FormData) {
  return run(z.object({ language: f.lang, title: f.required("A title", 200), day: f.day }), input, async (v, db) => { await db.insert(schema.milestones).values(v); return { message: "Added." }; });
}
export async function deleteMilestone(id: string) {
  return run(f.id, id, async (v, db) => { await db.delete(schema.milestones).where(eq(schema.milestones.id, v)); return {}; });
}

export async function addText(input: FormData) {
  return run(z.object({ language: f.lang, title: f.required("A title"), author: f.optional(300), sourceUrl: f.url, body: f.required("The text", 200_000) }), input, async (v, db) => {
    const [row] = await db.insert(schema.texts).values(v).returning({ id: schema.texts.id });
    redirect(`/library/texts/${row!.id}`);
  });
}
export async function deleteText(id: string) {
  return run(f.id, id, async (v, db) => { await db.delete(schema.texts).where(eq(schema.texts.id, v)); redirect("/library/texts"); });
}
/** Finishing a text logs the time and records a fresh encounter with every known expression it contains. */
export async function finishText(input: FormData) {
  return run(z.object({ id: f.id, minutes: f.minutes }), input, async (v, db, settings) => {
    const [text] = await db.select().from(schema.texts).where(eq(schema.texts.id, v.id));
    if (!text) throw new Refusal("This text no longer exists.");
    const tokens = tokenise(text.body, text.language);
    const met = (await activeTerms(db, text.language)).filter((t) => findTerm(text.body, t.term, text.language, tokens));
    await db.transaction(async (tx) => {
      await tx.update(schema.texts).set({ finishedAt: new Date() }).where(eq(schema.texts.id, text.id));
      await tx.insert(schema.activities).values({ language: text.language, skill: "reading", type: "read-close", minutes: v.minutes, title: text.title, url: text.sourceUrl, origin: "self", day: today(settings) });
      if (met.length) await tx.insert(schema.lexiconEvents).values(met.map((m) => ({ itemId: m.id, kind: "encounter" as const, sourceType: "reader", sourceId: text.id })));
    });
    return { message: `Recorded.${met.length ? ` You met ${met.length} of your expressions here.` : ""}` };
  });
}

export async function restoreBackup(input: FormData) {
  const file = input.get("file");
  return run(z.object({ confirm: z.literal("REPLACE", "Type REPLACE to confirm.") }), { confirm: input.get("confirm") }, async (_v, db) => {
    if (!(file instanceof File) || file.size === 0) throw new Refusal("Choose a backup file.");
    let json: unknown;
    try { json = JSON.parse(await file.text()); } catch { throw new Refusal("This file is not readable as a backup."); }
    try {
      const n = await restoreAll(db, json);
      await getSettings(db);
      return { message: `${n} records restored.` };
    } catch (e) {
      if (e instanceof BackupError) throw new Refusal(e.message);
      throw e;
    }
  });
}
