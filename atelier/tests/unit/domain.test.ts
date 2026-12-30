import { describe, expect, it } from "vitest";
import { activity, buildPlan, type PlanInput } from "@/lib/domain/planner";
import { cloze, compareAnswer, findTerm, normalise, sentenceAround } from "@/lib/domain/text";
import { measureText } from "@/lib/domain/metrics";
import { deriveStage, type StageEvent } from "@/lib/domain/stages";
import { interleave, schedule } from "@/lib/domain/srs";
import { addDays, dayIn, weekStart } from "@/lib/domain/dates";
import { createSession, hashPassphrase, verifyPassphrase, verifySession } from "@/lib/passphrase";
import { LANG_ORDER, LANGUAGES, type Lang, type Skill } from "@/lib/languages";

describe("text", () => {
  it("normalises without destroying letters", () => {
    expect(normalise("  Зва́жаючи на те, що… ")).toBe("зважаючи на те що");
    expect(normalise("Її під’їзд")).toBe("її під'їзд");
    expect(normalise("Йти")).toBe("йти");
  });
  it("grades typed answers with useful distinctions", () => {
    expect(compareAnswer("Un enjeu de taille", "un enjeu de taille", "fr")).toBe("exact");
    expect(compareAnswer("enjeu de taille", "un enjeu de taille", "fr")).toBe("article");
    expect(compareAnswer("des lors", "dès lors", "fr")).toBe("accents");
    expect(compareAnswer("un enjeux de taille", "un enjeu de taille", "fr")).toBe("close");
    expect(compareAnswer("un problème", "un enjeu de taille", "fr")).toBe("different");
    expect(compareAnswer("під'їзд", "під’їзд", "uk")).toBe("exact");
    expect(compareAnswer("  ", "x", "es")).toBe("empty");
    // й/и and ї/і are different letters, not accents
    expect(compareAnswer("іхній", "їхній", "uk")).toBe("close");
  });
  it("finds inflected expressions, and not lookalikes", () => {
    expect(findTerm("Il s'agit là de l'enjeu de taille du siècle.", "un enjeu de taille", "fr")).not.toBeNull();
    expect(findTerm("Ce sont des enjeux de taille.", "enjeu de taille", "fr")).not.toBeNull();
    expect(findTerm("Він не звернув жодної уваги на це.", "звернути увагу", "uk")).not.toBeNull();
    expect(findTerm("La mesa está puesta.", "mesura", "es")).toBeNull();
    expect(findTerm("texto", "", "es")).toBeNull();
  });
  it("hides the target in a cloze", () => {
    expect(cloze("C'est un enjeu de taille pour l'Europe.", "un enjeu de taille", "fr")).toBe("C'est un ______ pour l'Europe.");
    expect(cloze("Rien à voir.", "un enjeu de taille", "fr")).toBeNull();
  });
  it("captures the surrounding sentence", () => {
    expect(sentenceAround("Uno. Dos y tres. Cuatro.", "tres")).toBe("Dos y tres.");
  });
});

describe("metrics", () => {
  it("withholds lexical diversity for short texts", () => {
    const m = measureText("Hola. ¿Qué tal estás?", "es", 60);
    expect(m).toEqual({ words: 4, sentences: 2, wordsPerSentence: 2, lexicalDiversity: null, wordsPerMinute: 4 });
  });
  it("measures diversity over windows", () => {
    expect(measureText("palabra ".repeat(80), "es").lexicalDiversity).toBe(0.02);
    expect(measureText("", "es").wordsPerSentence).toBe(0);
  });
});

describe("stages", () => {
  const ev = (kind: StageEvent["kind"], outcome: StageEvent["outcome"], day: number): StageEvent => ({ kind, outcome, createdAt: new Date(Date.UTC(2026, 0, 1 + day)) });
  it("needs evidence before claiming anything", () => {
    expect(deriveStage([])).toBe("untested");
    expect(deriveStage([ev("encounter", null, 0)])).toBe("untested");
    expect(deriveStage([ev("recognition", "failure", 0)])).toBe("untested");
  });
  it("advances on separate days only", () => {
    expect(deriveStage([ev("recognition", "success", 0)])).toBe("recognition");
    expect(deriveStage([ev("recall", "success", 0), ev("recall", "success", 0)])).toBe("recognition");
    expect(deriveStage([ev("recall", "success", 0), ev("recall", "success", 3)])).toBe("recall");
    expect(deriveStage([ev("production", "success", 4), ev("production", "success", 9)])).toBe("production");
  });
  it("reserves internalization for sustained unprompted use", () => {
    const burst = [0, 1, 2, 3].map((d) => ev("spontaneous", "success", d));
    expect(deriveStage(burst)).toBe("production");
    expect(deriveStage([0, 8, 16, 24].map((d) => ev("spontaneous", "success", d)))).toBe("internalization");
  });
  it("falls back after two consecutive failures, and recovers", () => {
    const e = [ev("recall", "success", 0), ev("recall", "success", 3), ev("recall", "failure", 9), ev("recall", "failure", 10)];
    expect(deriveStage(e)).toBe("recognition");
    expect(deriveStage([...e, ev("recall", "success", 12)])).toBe("recall");
  });
});

describe("scheduling", () => {
  const fresh = { due: new Date(), stability: 0, difficulty: 0, scheduledDays: 0, learningSteps: 0, reps: 0, lapses: 0, state: 0, lastReview: null };
  it("lengthens after success and shortens after failure", () => {
    const t0 = new Date("2026-01-01T12:00:00Z");
    const a = schedule(fresh, 3, t0);
    expect(a.due.getTime()).toBeGreaterThan(t0.getTime() + 20 * 3600e3);
    const b = schedule(a, 3, a.due);
    expect(b.scheduledDays).toBeGreaterThan(a.scheduledDays);
    const c = schedule(b, 1, b.due);
    expect(c.scheduledDays).toBeLessThan(b.scheduledDays);
    expect(c.lapses).toBe(1);
  });
  it("interleaves languages", () => {
    const out = interleave(["a1", "a2", "a3", "b1", "b2", "c1"], (s) => s[0]!);
    expect(out).toHaveLength(6);
    for (let i = 1; i < out.length; i++) expect(out[i]![0]).not.toBe(out[i - 1]![0]);
  });
});

describe("dates", () => {
  it("uses the learner's day", () => {
    const t = new Date("2026-03-02T03:00:00Z");
    expect(dayIn("America/Chicago", t)).toBe("2026-03-01");
    expect(dayIn(null, t)).toBe("2026-03-02");
    expect(weekStart("2026-03-01")).toBe("2026-02-23");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });
});

describe("sessions", () => {
  const secret = "s".repeat(40);
  it("verifies passphrases", () => {
    const h = hashPassphrase("correct horse battery");
    expect(verifyPassphrase("correct horse battery", h)).toBe(true);
    expect(verifyPassphrase("wrong", h)).toBe(false);
    expect(verifyPassphrase("", "")).toBe(false);
  });
  it("rejects expired, forged and orphaned sessions", () => {
    const h = hashPassphrase("x");
    const t = createSession(secret, h, 1000, 0);
    expect(verifySession(t, secret, h, 500)).toBe(true);
    expect(verifySession(t, secret, h, 1500)).toBe(false);
    expect(verifySession(t.replace(/^\d+/, "9999999999999"), secret, h, 500)).toBe(false);
    expect(verifySession(t, secret, hashPassphrase("y"), 500)).toBe(false);
    expect(verifySession(t, "", h, 500)).toBe(false);
    expect(verifySession(undefined, secret, h)).toBe(false);
  });
});

describe("planner", () => {
  const priorities = Object.fromEntries(LANG_ORDER.map((l) => [l, LANGUAGES[l].priority])) as Record<Lang, number>;
  const base: PlanInput = { day: "2026-01-05", minutes: 60, priorities, recentByLang: {}, recentBySkill: {}, lastPlanned: {}, due: 0, difficulties: {}, preferences: {} };

  it.each([5, 15, 30, 45, 60, 90, 120])("fills exactly %i minutes with unique blocks", (minutes) => {
    for (const due of [0, 3, 200]) {
      const plan = buildPlan({ ...base, minutes, due });
      expect(plan.reduce((s, b) => s + b.minutes, 0)).toBe(minutes);
      expect(plan.every((b) => b.minutes >= 5)).toBe(true);
      expect(new Set(plan.map((b) => b.id)).size).toBe(plan.length);
    }
  });
  it("is deterministic", () => expect(buildPlan(base)).toEqual(buildPlan(base)));
  it("never exceeds a quarter of a long session on review", () => {
    expect(buildPlan({ ...base, minutes: 120, due: 500 })[0]!.minutes).toBe(30);
  });
  it("respects exclusions", () => {
    const plan = buildPlan({ ...base, priorities: { es: 0, fr: 0, uk: 100, ru: 0, pl: 0 }, preferences: { shadow: 0 } });
    expect(new Set(plan.map((b) => b.language))).toEqual(new Set(["uk"]));
    expect(plan.some((b) => b.activity === "shadow")).toBe(false);
    expect(buildPlan({ ...base, priorities: { es: 0, fr: 0, uk: 0, ru: 0, pl: 0 } })).toEqual([]);
  });
  it("asks for no Russian production", () => {
    const plan = buildPlan({ ...base, priorities: { es: 0, fr: 0, uk: 0, ru: 1, pl: 0 }, minutes: 120 });
    expect(plan.every((b) => /^(read|listen)/.test(b.activity))).toBe(true);
  });

  it.each([15, 30, 60, 120])("converges on the chosen priorities over twelve weeks at %i minutes", (minutes) => {
    const log: { day: string; l: Lang; skill: string; m: number }[] = [];
    const lastPlanned: Record<string, string> = {};
    let day = "2026-01-05";
    const kinds = new Set<string>();
    for (let i = 0; i < 84; i++) {
      const window = log.filter((x) => x.day >= addDays(day, -28));
      const recentByLang: Partial<Record<Lang, number>> = {};
      const recentBySkill: Partial<Record<Lang, Partial<Record<Skill, number>>>> = {};
      for (const x of window) {
        recentByLang[x.l] = (recentByLang[x.l] ?? 0) + x.m;
        const s = (recentBySkill[x.l] ??= {});
        s[x.skill as Skill] = (s[x.skill as Skill] ?? 0) + x.m;
      }
      for (const b of buildPlan({ ...base, day, minutes, recentByLang, recentBySkill, lastPlanned })) {
        log.push({ day, l: b.language!, skill: activity(b.activity)!.skill, m: b.minutes });
        lastPlanned[`${b.language}:${b.activity}`] = day;
        kinds.add(`${b.language}:${b.activity}`);
      }
      day = addDays(day, 1);
    }
    const total = log.reduce((s, x) => s + x.m, 0);
    for (const l of LANG_ORDER) {
      const pct = (100 * log.filter((x) => x.l === l).reduce((s, x) => s + x.m, 0)) / total;
      expect(Math.abs(pct - priorities[l]), `${l} received ${pct.toFixed(1)}%`).toBeLessThan(4);
    }
    expect([...kinds].filter((k) => k.startsWith("es:")).length).toBeGreaterThan(3);
  });
});
