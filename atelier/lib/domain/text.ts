import type { Lang } from "@/lib/languages";

const APOSTROPHES = /['’ʼ‘`´]/g;

/** Lower-case, unify apostrophes, drop Cyrillic stress marks and punctuation. Accents that carry meaning are kept. */
export function normalise(input: string): string {
  return input
    .normalize("NFC")
    .toLowerCase()
    .replace(/(\p{Script=Cyrillic})\u0301/gu, "$1")
    .replace(APOSTROPHES, "'")
    .replace(/[^\p{L}\p{M}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const termKey = (term: string) => normalise(term);

/** Remove accents from Latin letters only; й and ї are letters in their own right. */
const foldAccents = (s: string) =>
  [...s].map((c) => (/\p{Script=Latin}/u.test(c) ? c.normalize("NFD").replace(/\p{M}/gu, "").replace("ł", "l") : c === "ё" ? "е" : c)).join("");

const ARTICLES: Partial<Record<Lang, RegExp>> = {
  fr: /^(?:(?:un|une|des|le|la|les|du) |l')/,
  es: /^(?:un|una|unos|unas|el|la|los|las) /,
};

export function levenshtein(a: string, b: string): number {
  const x = [...a], y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const row = [i];
    for (let j = 1; j <= y.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[y.length]!;
}

export type Verdict = "exact" | "accents" | "article" | "close" | "different" | "empty";

/** Compare a typed answer with the target. A verdict only suggests a grade; the learner decides. */
export function compareAnswer(given: string, target: string, language: Lang): Verdict {
  const g = normalise(given), t = normalise(target);
  if (!g) return "empty";
  if (g === t) return "exact";
  if (foldAccents(g) === foldAccents(t)) return "accents";
  const strip = ARTICLES[language];
  if (strip && foldAccents(g.replace(strip, "")) === foldAccents(t.replace(strip, ""))) return "article";
  const allowed = Math.max(1, Math.floor([...t].length / 8));
  return [...t].length > 3 && levenshtein(foldAccents(g), foldAccents(t)) <= allowed ? "close" : "different";
}

export type Token = { text: string; key: string; start: number; end: number };

/** Words with their positions. Apostrophes belong to the word in Ukrainian and split it elsewhere (l'enjeu → l, enjeu). */
export function tokenise(text: string, language: Lang): Token[] {
  const cyrillic = language === "uk" || language === "ru";
  const pattern = cyrillic ? /[\p{L}\p{M}\p{N}]+(?:['’ʼ‘-][\p{L}\p{M}\p{N}]+)*/gu : /[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*/gu;
  return [...text.matchAll(pattern)].map((m) => ({
    text: m[0],
    key: foldAccents(normalise(m[0]).replace(/'/g, "")),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** Do two forms plausibly belong to the same word? Prefix-based: catches regular inflection, misses suppletion. */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const short = Math.min(a.length, b.length), long = Math.max(a.length, b.length);
  if (short < 4 || long - short > 4) return false;
  let shared = 0;
  while (shared < short && a[shared] === b[shared]) shared++;
  return shared >= Math.max(3, Math.ceil(long * 0.6));
}

/** Find an expression in running text, allowing inflection and up to two intervening words per gap. */
export function findTerm(text: string, term: string, language: Lang, tokens = tokenise(text, language)): { start: number; end: number } | null {
  // The article is dropped so that "un enjeu de taille" is also found in "l'enjeu de taille".
  const bare = term.replace(/\([^)]*\)/g, " ").trim().replace(APOSTROPHES, "'");
  const withoutArticle = ARTICLES[language] ? bare.replace(new RegExp(ARTICLES[language].source, "i"), "") : bare;
  const wanted = tokenise(withoutArticle || bare, language).map((t) => t.key);
  if (!wanted.length) return null;
  for (let i = 0; i < tokens.length; i++) {
    if (!sameWord(tokens[i]!.key, wanted[0]!)) continue;
    let at = i, matched = 1;
    while (matched < wanted.length) {
      const next = [at + 1, at + 2, at + 3].find((j) => tokens[j] && sameWord(tokens[j]!.key, wanted[matched]!));
      if (next === undefined) break;
      at = next;
      matched++;
    }
    if (matched === wanted.length) return { start: tokens[i]!.start, end: tokens[at]!.end };
  }
  return null;
}

/**
 * Blank the expression out of an example, or null when it cannot be located. When an irregular verb hides the first
 * word (avoir beau → "on a beau"), the rest of the expression is blanked instead.
 */
export function cloze(example: string, term: string, language: Lang): string | null {
  const words = term.trim().split(/\s+/);
  let hit = findTerm(example, term, language);
  for (let skip = 1; !hit && skip <= 2; skip++) {
    const rest = words.slice(skip).join(" ");
    if (rest.length >= 4) hit = findTerm(example, rest, language);
  }
  return hit ? `${example.slice(0, hit.start)}______${example.slice(hit.end)}` : null;
}

export const splitSentences = (text: string) =>
  text.split(/(?<=[.!?…]["»”)]?)\s+|\n+/u).map((s) => s.trim()).filter((s) => /\p{L}/u.test(s));

/** The sentence around a selection, used as the original context of a captured expression. */
export function sentenceAround(paragraph: string, selection: string): string {
  return splitSentences(paragraph).find((s) => s.includes(selection)) ?? paragraph.slice(0, 300);
}

export type Segment<T> = { text: string; item?: T };
/** Cut a paragraph into plain stretches and stretches that are studied expressions (first occurrence of each, no overlaps). */
export function segment<T extends { term: string }>(paragraph: string, terms: T[], language: Lang): Segment<T>[] {
  const tokens = tokenise(paragraph, language);
  const hits = terms.flatMap((item) => { const h = findTerm(paragraph, item.term, language, tokens); return h ? [{ ...h, item }] : []; })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Segment<T>[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.start < at) continue;
    if (h.start > at) out.push({ text: paragraph.slice(at, h.start) });
    out.push({ text: paragraph.slice(h.start, h.end), item: h.item });
    at = h.end;
  }
  if (at < paragraph.length) out.push({ text: paragraph.slice(at) });
  return out;
}
