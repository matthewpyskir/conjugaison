import type { Lang } from "@/lib/languages";
import { splitSentences, tokenise } from "./text";

export type TextMetrics = {
  words: number;
  sentences: number;
  wordsPerSentence: number;
  /** Moving-average type–token ratio over 50-word windows; null when the text is too short for it to mean anything. */
  lexicalDiversity: number | null;
  wordsPerMinute: number | null;
};

const WINDOW = 50;

export function measureText(text: string, language: Lang, durationSec?: number): TextMetrics {
  const words = tokenise(text, language).map((t) => t.key);
  const sentences = splitSentences(text).length;
  let lexicalDiversity: number | null = null;
  if (words.length >= WINDOW) {
    let sum = 0;
    const windows = words.length - WINDOW + 1;
    for (let i = 0; i < windows; i++) sum += new Set(words.slice(i, i + WINDOW)).size / WINDOW;
    lexicalDiversity = round(sum / windows, 3);
  }
  return {
    words: words.length,
    sentences,
    wordsPerSentence: sentences ? round(words.length / sentences, 1) : 0,
    lexicalDiversity,
    wordsPerMinute: durationSec && durationSec >= 30 ? round(words.length / (durationSec / 60), 1) : null,
  };
}
const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
