import { expect, it } from "vitest";
import { STARTERS } from "@/content/starters";
import { CONTRAST } from "@/content/contrast";
import { TASKS } from "@/content/prompts";
import { cloze, normalise, termKey } from "@/lib/domain/text";
import { LANG_ORDER } from "@/lib/languages";

it("starter examples contain their expression, so clozes work", () => {
  const missing = STARTERS.filter((s) => cloze(s.example, s.term, s.language) === null).map((s) => s.term);
  // Irregular forms the matcher cannot reach; the review falls back to definition and situation only.
  expect(missing).toEqual([]);
});
it("starter terms are unique", () => expect(new Set(STARTERS.map((s) => s.language + termKey(s.term))).size).toBe(STARTERS.length));
it("cues never reveal the expression", () => {
  for (const s of STARTERS) expect(normalise(s.cue).includes(normalise(s.term)), s.term).toBe(false);
});
it("contrast items are well formed", () => {
  expect(new Set(CONTRAST.map((c) => c.id)).size).toBe(CONTRAST.length);
  for (const c of CONTRAST) {
    const o = c.options.filter(Boolean);
    expect(new Set(o).size, c.id).toBe(o.length);
    expect(c.from).not.toBe(c.language);
  }
  for (const l of LANG_ORDER) expect(CONTRAST.filter((c) => c.language === l).length).toBeGreaterThanOrEqual(5);
});
it("task keys are unique", () => expect(new Set(TASKS.map((t) => t.key)).size).toBe(TASKS.length));
