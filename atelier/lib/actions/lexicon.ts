"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { STARTERS } from "@/content/starters";
import { today } from "@/lib/data/core";
import { addItem, refreshStage } from "@/lib/data/lexicon";
import { logTimed } from "@/lib/data/time";
import { schema } from "@/lib/db";
import { schedule } from "@/lib/domain/srs";
import { termKey } from "@/lib/domain/text";
import { isLang } from "@/lib/languages";
import { f, Refusal, run } from "./shared";

const lines = z.string().max(5000).default("").transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean));
const itemFields = {
  language: f.lang, term: f.required("The expression"), kind: f.kind, register: f.register, translation: f.optional(500), definition: f.optional(),
  examples: lines, related: lines, grammar: f.optional(), cue: f.optional(), contextText: f.optional(), contextSource: f.optional(500),
};
const hasMeaning = (v: { translation: string; definition: string }) => Boolean(v.translation || v.definition);
const NEEDS_MEANING = "Give a translation or a definition, otherwise it cannot be reviewed.";
const readable = (term: string) => { if (!termKey(term)) throw new Refusal("The expression needs at least one letter."); };

export async function saveNewItem(input: FormData | Record<string, unknown>) {
  return run(z.object({ ...itemFields, known: f.checkbox.optional(), source: z.enum(["manual", "reader", "field", "expression"]).default("manual") }).refine(hasMeaning, NEEDS_MEANING), input, async (v, db) => {
    readable(v.term);
    const r = await db.transaction((tx) => addItem(tx, v));
    return { ...r, message: r.created ? `“${v.term}” added.` : `“${v.term}” was already in your lexicon. This encounter was recorded.` };
  });
}

export async function updateItem(input: FormData) {
  return run(z.object({ id: f.id, ...itemFields }).omit({ language: true }).refine(hasMeaning, NEEDS_MEANING), input, async ({ id, ...v }, db) => {
    readable(v.term);
    const [current] = await db.select().from(schema.lexiconItems).where(eq(schema.lexiconItems.id, id));
    if (!current) throw new Refusal("This entry no longer exists.");
    const key = termKey(v.term);
    const [clash] = await db.select({ id: schema.lexiconItems.id }).from(schema.lexiconItems).where(and(eq(schema.lexiconItems.language, current.language), eq(schema.lexiconItems.termKey, key)));
    if (clash && clash.id !== id) throw new Refusal("Another entry already has this expression.");
    await db.update(schema.lexiconItems).set({ ...v, termKey: key, updatedAt: new Date() }).where(eq(schema.lexiconItems.id, id));
    return { message: "Saved." };
  });
}

export async function setArchived(input: { id: string; archived: boolean }) {
  return run(z.object({ id: f.id, archived: z.boolean() }), input, async (v, db) => {
    await db.update(schema.lexiconItems).set({ archived: v.archived }).where(eq(schema.lexiconItems.id, v.id));
    return {};
  });
}

/** One entry per line: expression ; translation ; example (optional). */
export async function bulkAdd(input: FormData) {
  return run(z.object({ language: f.lang, known: f.checkbox.optional(), list: f.required("The list", 50_000) }), input, async (v, db) => {
    const rows = v.list.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => {
      const [term, translation, example] = l.split(/\s*[;\t]\s*/);
      if (!term || !translation || !termKey(term)) throw new Refusal(`Line ${i + 1} needs an expression and a translation separated by a semicolon. Nothing was added.`);
      if (term.length > 300 || translation.length > 500) throw new Refusal(`Line ${i + 1} is too long. Nothing was added.`);
      return { term, translation, examples: example ? [example] : [] };
    });
    if (rows.length > 500) throw new Refusal("Please add at most 500 lines at a time.");
    const added = await db.transaction(async (tx) => {
      let n = 0;
      for (const r of rows) if ((await addItem(tx, { ...r, language: v.language, known: v.known, kind: r.term.includes(" ") ? "collocation" : "word" })).created) n++;
      return n;
    });
    return { message: `${added} added${rows.length > added ? `, ${rows.length - added} already present` : ""}.` };
  });
}

export async function addStarters(language: string) {
  return run(f.lang, language, async (l, db) => {
    const added = await db.transaction(async (tx) => {
      let n = 0;
      for (const { example, ...s } of STARTERS.filter((x) => x.language === l && isLang(x.language))) if ((await addItem(tx, { ...s, examples: [example], source: "starter" })).created) n++;
      return n;
    });
    return { message: `${added} expressions added.` };
  });
}

const EXERCISE = z.enum(["recognition", "recall", "production"]);
/** Record one review. The event id is made by the browser, so a retry after a lost connection cannot count twice. */
export async function gradeCard(input: { eventId: string; cardId: string; exercise: z.infer<typeof EXERCISE>; rating: number; response: string; durationMs: number }) {
  return run(
    z.object({ eventId: f.uuid, cardId: f.id, exercise: EXERCISE, rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), response: f.optional(3000), durationMs: z.number().min(0) }),
    input,
    async (v, db, settings) => db.transaction(async (tx) => {
      const [card] = await tx.select().from(schema.cards).where(eq(schema.cards.id, v.cardId)).for("update");
      if (!card) throw new Refusal("This card no longer exists.");
      if ((v.exercise === "recognition") !== (card.mode === "receptive")) throw new Refusal("This card does not match the exercise.");
      const durationMs = Math.round(Math.min(v.durationMs, 180_000)); // an abandoned screen is not study time
      const [event] = await tx.insert(schema.lexiconEvents).values({
        id: v.eventId, itemId: card.itemId, kind: v.exercise, rating: v.rating, outcome: v.rating === 1 ? "failure" : v.rating === 2 ? "partial" : "success", response: v.response, durationMs,
      }).onConflictDoNothing().returning({ id: schema.lexiconEvents.id });
      if (!event) return {};
      const now = new Date();
      await tx.update(schema.cards).set({ ...schedule(card, v.rating, now), introducedAt: card.introducedAt ?? now }).where(eq(schema.cards.id, card.id));
      if (card.mode === "receptive" && v.rating >= 3) {
        // Understanding is established; production begins tomorrow.
        await tx.insert(schema.cards).values({ itemId: card.itemId, mode: "productive", due: new Date(now.getTime() + 20 * 3600e3) }).onConflictDoNothing();
      }
      await refreshStage(tx, card.itemId, settings.timezone);
      const [item] = await tx.select({ language: schema.lexiconItems.language }).from(schema.lexiconItems).where(eq(schema.lexiconItems.id, card.itemId));
      await logTimed(tx, { language: item!.language, skill: "active_vocabulary", type: "review", seconds: durationMs / 1000, day: today(settings) });
      return {};
    }),
    { refresh: false },
  );
}
