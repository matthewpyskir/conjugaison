import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { openDatabase, schema, type Db } from "@/lib/db";
import { exportAll, restoreAll } from "@/lib/data/backup";
import { addItem, listItems, refreshStage, reviewQueue } from "@/lib/data/lexicon";
import { nextTask } from "@/lib/data/samples";
import { composePlan, todaysPlan } from "@/lib/data/time";
import { getSettings } from "@/lib/data/core";
import { latestAssessments, patterns } from "@/lib/data/evidence";
import { learnerBrief } from "@/lib/ai/brief";

let db: Db;
beforeAll(async () => { db = await openDatabase("", "memory://"); });

describe("data layer", () => {
  it("seeds settings and preliminary self-assessments once", async () => {
    expect((await getSettings(db)).priorities).toMatchObject({ es: 35, fr: 35, uk: 20, ru: 5, pl: 5 });
    const levels = await latestAssessments(db, "es");
    expect(levels.map((l) => [l.skill, l.basis, l.level])).toContainEqual(["listening", "self", "B1+"]);
  });

  it("adds, deduplicates and finds expressions", async () => {
    const a = await addItem(db, { language: "fr", term: "Un enjeu de taille", translation: "a major issue", examples: ["C'est un enjeu de taille."] });
    const b = await addItem(db, { language: "fr", term: "un  enjeu de taille", translation: "again" });
    expect(a.created).toBe(true);
    expect(b).toEqual({ id: a.id, created: false });
    expect((await listItems(db, { q: "major" })).total).toBe(1);
    expect((await listItems(db, { q: "%" })).total).toBe(0);
    expect((await listItems(db, { language: "es" })).total).toBe(0);
  });

  it("limits new cards, sends known items to production, and counts today's allowance", async () => {
    for (let i = 0; i < 5; i++) await addItem(db, { language: "es", term: `palabra${i}`, translation: `word ${i}` });
    const known = await addItem(db, { language: "uk", term: "дати раду", translation: "to cope", known: true });
    const { queue } = await reviewQueue(db, { newPerDay: 3, timezone: "UTC" });
    expect(queue.filter((c) => c.isNew && c.exercise === "recognition")).toHaveLength(3);
    expect(queue.find((c) => c.itemId === known.id)?.exercise).toBe("recall");
    await db.update(schema.cards).set({ introducedAt: new Date(), due: new Date(Date.now() + 86_400_000) }).where(eq(schema.cards.itemId, queue.find((c) => c.isNew && c.exercise === "recognition")!.itemId));
    const later = await reviewQueue(db, { newPerDay: 3, timezone: "UTC" });
    expect(later.queue.filter((c) => c.exercise === "recognition")).toHaveLength(2);
  });

  it("moves an expression to sentence production once recalled", async () => {
    const { rows } = await listItems(db, { language: "uk" });
    const id = rows[0]!.id;
    for (const d of [1, 3]) await db.insert(schema.lexiconEvents).values({ itemId: id, kind: "recall", outcome: "success", createdAt: new Date(Date.now() - d * 86_400_000) });
    expect(await refreshStage(db, id, "UTC")).toBe("recall");
    expect((await reviewQueue(db, { newPerDay: 0, timezone: "UTC", language: "uk" })).queue[0]?.exercise).toBe("production");
  });

  it("keeps one plan per day", async () => {
    const s = await getSettings(db);
    const first = await todaysPlan(db, s);
    expect(first.blocks[0]?.activity).toBe("review");
    expect(await todaysPlan(db, s)).toEqual(first);
    expect((await composePlan(db, s, 30)).reduce((n, b) => n + b.minutes, 0)).toBe(30);
  });

  it("asks for benchmarks first", async () => expect((await nextTask(db, "fr")).benchmark).toBe(true));

  it("groups evidence and leaves out what was dismissed", async () => {
    const base = { language: "fr" as const, skill: "writing" as const, category: "interference" as const, origin: "self" as const, sourceType: "field" };
    await db.insert(schema.observations).values([{ ...base, pattern: "pas de" }, { ...base, pattern: "pas de" }, { ...base, pattern: "wrong", dismissed: true }, { ...base, pattern: "fine", difficulty: false }]);
    expect((await patterns(db, { language: "fr" })).map((p) => [p.pattern, p.count])).toEqual([["pas de", 2]]);
  });

  it("gives models a short digest, not the history", async () => {
    const brief = await learnerBrief(db, "fr");
    expect(brief).toContain("pas de");
    expect(brief.length).toBeLessThanOrEqual(2500);
  });

  it("restores a backup exactly, and refuses damaged ones without losing data", async () => {
    const backup = JSON.parse(JSON.stringify(await exportAll(db)));
    await expect(restoreAll(db, { format: "other" })).rejects.toThrow("not a Polyglot Atelier backup");
    const broken = structuredClone(backup);
    broken.tables.cards[0].itemId = "missing";
    await expect(restoreAll(db, broken)).rejects.toThrow("Nothing was changed");
    expect(JSON.parse(JSON.stringify(await exportAll(db))).tables).toEqual(backup.tables);

    const other = await openDatabase("", "memory://");
    await restoreAll(other, backup);
    expect(JSON.parse(JSON.stringify(await exportAll(other))).tables).toEqual(backup.tables);
  });
});
