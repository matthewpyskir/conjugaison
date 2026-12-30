"use server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { CONTRAST } from "@/content/contrast";
import { task as findTask } from "@/content/prompts";
import { AiError, askStructured } from "@/lib/ai";
import { learnerBrief } from "@/lib/ai/brief";
import { ExpressionResult, expressionInput, expressionSystem } from "@/lib/ai/expression";
import { today } from "@/lib/data/core";
import { activeTerms, addItem, refreshStage } from "@/lib/data/lexicon";
import { logTimed } from "@/lib/data/time";
import { schema } from "@/lib/db";
import { measureText } from "@/lib/domain/metrics";
import { findTerm, tokenise } from "@/lib/domain/text";
import type { Skill } from "@/lib/languages";
import { f, Refusal, run } from "./shared";

export async function submitDrill(input: { eventId: string; itemId: string; answer: string; durationMs: number }) {
  return run(z.object({ eventId: f.uuid, itemId: f.id, answer: z.string().max(200), durationMs: z.number().min(0) }), input, async (v, db, settings) => {
    const item = CONTRAST.find((c) => c.id === v.itemId);
    if (!item) throw new Refusal("This item no longer exists.");
    const right = v.answer === item.options[0];
    const [row] = await db.insert(schema.observations).values({
      id: v.eventId, language: item.language, skill: "grammatical_spontaneity", category: "interference", pattern: item.pattern, excerpt: v.answer, correction: item.options[0],
      note: item.sentence, interferenceFrom: item.from, origin: "exercise", difficulty: !right, sourceType: "contrast", sourceId: item.id,
    }).onConflictDoNothing().returning({ id: schema.observations.id });
    if (row) await logTimed(db, { language: item.language, skill: "grammatical_spontaneity", type: "contrast", seconds: Math.min(v.durationMs / 1000, 120), day: today(settings) });
    return {};
  }, { refresh: false });
}

export async function saveSample(input: { id: string; language: string; taskKey: string; body: string; durationSec: number }) {
  return run(z.object({ id: f.uuid, language: f.lang, taskKey: f.id, body: f.required("The text", 40_000), durationSec: z.number().min(0).max(6 * 3600) }), input, async (v, db, settings) => {
    const task = findTask(v.taskKey);
    if (!task) throw new Refusal("This task no longer exists.");
    const tokens = tokenise(v.body, v.language);
    if (tokens.length < 20) throw new Refusal("Write at least twenty words, so that there is something to compare later.");
    const metrics = measureText(v.body, v.language, v.durationSec);
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(schema.samples).values({ id: v.id, language: v.language, taskKey: v.taskKey, prompt: task.prompt, body: v.body, durationSec: Math.round(v.durationSec), metrics }).onConflictDoNothing().returning({ id: schema.samples.id });
      if (row) await logTimed(tx, { language: v.language, skill: "writing", type: "writing", seconds: v.durationSec, title: task.title, day: today(settings) });
    });
    const used = (await activeTerms(db, v.language)).filter((t) => findTerm(v.body, t.term, v.language, tokens)).map(({ id, term }) => ({ id, term }));
    return { sampleId: v.id, metrics, used };
  });
}

/** The learner confirms which studied expressions were really used; string matching alone is not evidence. */
export async function confirmUse(input: { sampleId: string; itemIds: string[] }) {
  return run(z.object({ sampleId: f.id, itemIds: z.array(f.id).max(200) }), input, async (v, db, settings) => {
    const [sample] = await db.select().from(schema.samples).where(eq(schema.samples.id, v.sampleId));
    if (!sample) throw new Refusal("This text no longer exists.");
    if (v.itemIds.length) await db.transaction(async (tx) => {
      const items = await tx.select().from(schema.lexiconItems).where(and(inArray(schema.lexiconItems.id, v.itemIds), eq(schema.lexiconItems.language, sample.language)));
      for (const item of items) {
        const hit = findTerm(sample.body, item.term, item.language);
        await tx.insert(schema.lexiconEvents).values({
          id: `${sample.id}:${item.id}`, itemId: item.id, kind: "spontaneous", outcome: "success", sourceType: "writing", sourceId: sample.id,
          response: hit ? sample.body.slice(Math.max(0, hit.start - 80), hit.end + 80) : "",
        }).onConflictDoNothing();
        await refreshStage(tx, item.id, settings.timezone);
      }
    });
    return { message: "Recorded." };
  });
}

export async function checkExpression(input: FormData) {
  return run(z.object({ language: f.lang, text: f.required("A sentence or idea", 1500), intent: f.optional(300) }), input, async (v, db) => {
    let answer;
    try {
      answer = await askStructured(db, { task: "expression", system: expressionSystem(v.language), input: expressionInput({ ...v, brief: await learnerBrief(db, v.language) }), schema: ExpressionResult });
    } catch (e) {
      if (e instanceof AiError) throw new Refusal(e.message);
      throw e;
    }
    const { data } = answer;
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(schema.expressionChecks).values({ id, language: v.language, input: v.text, intent: v.intent, result: data, model: answer.model });
      if (data.issues.length) await tx.insert(schema.observations).values(data.issues.map((i) => ({
        language: v.language, skill: SKILL_OF[i.category] ?? "writing", category: i.category, pattern: i.pattern.slice(0, 200), excerpt: i.excerpt, correction: i.correction, note: i.explanation,
        // A model may name the target language as its own source of interference; that says nothing.
        interferenceFrom: i.interference_from === v.language ? null : i.interference_from, origin: "ai" as const, sourceType: "expression", sourceId: id,
      })));
    });
    return { id };
  });
}
const SKILL_OF: Record<string, Skill> = { grammar: "grammatical_spontaneity", word_order: "grammatical_spontaneity", lexis: "active_vocabulary", collocation: "active_vocabulary", register: "register", interference: "grammatical_spontaneity", orthography: "writing" };

/** Something said, or not said, in real life. The most valuable evidence the app can receive. */
export async function addFieldNote(input: FormData) {
  return run(
    z.object({ language: f.lang, category: f.category, intended: f.required("What you wanted to say", 1000), said: f.optional(1000), better: f.optional(300), from: f.source, learn: f.checkbox.optional() }),
    input,
    async (v, db) => {
      if (v.learn && !v.better) throw new Refusal("To add it to your lexicon, fill in the better way of saying it.");
      const added = await db.transaction(async (tx) => {
        await tx.insert(schema.observations).values({
          language: v.language, skill: v.category === "register" ? "register" : v.category === "pronunciation" ? "pronunciation" : "speaking", category: v.category,
          pattern: (v.better || v.intended).slice(0, 200), excerpt: v.said, correction: v.better, note: v.intended, interferenceFrom: v.from === v.language ? null : v.from ?? null, origin: "self", sourceType: "field",
        });
        return v.learn ? addItem(tx, { language: v.language, term: v.better, translation: v.intended, cue: v.intended, kind: "formula", source: "field", known: true }) : null;
      });
      return { message: added?.created ? "Noted, and queued for production practice." : "Noted." };
    },
  );
}

export async function dismissObservation(id: string) {
  return run(f.id, id, async (v, db) => {
    await db.update(schema.observations).set({ dismissed: true }).where(eq(schema.observations.id, v));
    return {};
  });
}
