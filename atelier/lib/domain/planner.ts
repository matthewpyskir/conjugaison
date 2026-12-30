import { LANG_ORDER, LANGUAGES, type Lang, type Skill } from "@/lib/languages";

export type ActivityDef = {
  key: string;
  label: string;
  skill: Skill;
  side: "input" | "output" | "form";
  /** Restrict to some languages; default is all with focus on the skill. */
  langs?: Lang[];
  min: number;
  max: number;
  instruction: string;
  href?: (l: Lang) => string;
  hrefLabel?: string;
  /** The app measures the time itself, so ticking the block off must not log it twice. */
  timed?: boolean;
};

export const ACTIVITIES: ActivityDef[] = [
  { key: "writing", label: "Timed writing", skill: "writing", side: "output", min: 10, max: 25, timed: true,
    instruction: "Write to the prompt without a dictionary. The text joins your archive and will be compared with later attempts.",
    href: (l) => `/laboratory/writing?lang=${l}`, hrefLabel: "Open the writing desk" },
  { key: "contrast", label: "Contrastive drill", skill: "grammatical_spontaneity", side: "form", min: 5, max: 10, timed: true,
    instruction: "Separate forms your languages tend to blur: false friends, borrowed syntax, government of verbs.",
    href: (l) => `/laboratory/contrast?lang=${l}`, hrefLabel: "Open the drill" },
  { key: "listen-close", label: "Close listening", skill: "listening", side: "input", min: 10, max: 25,
    instruction: "Take three to five minutes of real speech. Listen once and summarise it aloud. Listen again and write down what you missed. Only then check a transcript.",
    href: (l) => `/immersion?lang=${l}`, hrefLabel: "Record what you heard" },
  { key: "listen-wide", label: "Extended listening", skill: "listening", side: "input", min: 15, max: 40,
    instruction: "A podcast, debate or interview you would choose in English. Do not pause. Note one expression you would like to own.",
    href: (l) => `/immersion?lang=${l}`, hrefLabel: "Record what you heard" },
  { key: "read-close", label: "Close reading", skill: "reading", side: "input", min: 10, max: 30,
    instruction: "One demanding text. Mark expressions as you go, then restate the argument in two sentences of your own.",
    href: (l) => `/library/texts?lang=${l}`, hrefLabel: "Open the reading room" },
  { key: "read-wide", label: "Extended reading", skill: "reading", side: "input", min: 15, max: 40,
    instruction: "Read for the pleasure of the content. Look up a word only when the sentence fails without it.",
    href: (l) => `/immersion?lang=${l}`, hrefLabel: "Record what you read" },
  { key: "shadow", label: "Shadowing", skill: "pronunciation", side: "output", min: 5, max: 15,
    instruction: "Choose one minute of a speaker worth imitating. Repeat it half a beat behind them, six times: rhythm first, melody second, sounds last." },
  { key: "monologue", label: "4–3–2 monologue", skill: "speaking", side: "output", min: 10, max: 15,
    instruction: "Explain one idea aloud in four minutes, then again in three, then in two. The content stays the same; the hesitation should not.",
    href: () => "/conversation", hrefLabel: "Note what you could not say" },
  { key: "conversation", label: "Real conversation", skill: "speaking", side: "output", min: 15, max: 40,
    instruction: "Talk to someone on a subject you would find easy in English. Afterwards write down two things you could not say as you wanted.",
    href: () => "/conversation", hrefLabel: "Note what you could not say" },
  { key: "back-translation", label: "Back-translation", skill: "active_vocabulary", side: "output", min: 10, max: 20,
    instruction: "Put a short paragraph into English. Set the original aside for ten minutes, translate it back, and study every difference." },
  { key: "registers", label: "One idea, three registers", skill: "register", side: "output", min: 10, max: 15,
    instruction: "Say the same thing to a close friend, in a meeting, and from a lectern. Notice what changes besides the vocabulary.",
    href: (l) => `/laboratory/expression?lang=${l}`, hrefLabel: "Open the expression laboratory" },
];
export const activity = (key: string) => ACTIVITIES.find((a) => a.key === key);

export type PlanBlock = {
  id: string;
  /** null for the mixed review session. */
  language: Lang | null;
  activity: string;
  label: string;
  minutes: number;
  instruction: string;
  reason: string;
  href?: string;
  hrefLabel?: string;
  timed: boolean;
  status: "open" | "done" | "skipped";
};

export type PlanInput = {
  day: string;
  minutes: number;
  priorities: Record<Lang, number>;
  /** Minutes per language over the last 28 days, today excluded. */
  recentByLang: Partial<Record<Lang, number>>;
  /** Minutes per language and skill over the same period. */
  recentBySkill: Partial<Record<Lang, Partial<Record<Skill, number>>>>;
  /** Most recent day each "lang:activity" pair was planned. */
  lastPlanned: Record<string, string>;
  due: number;
  /** Difficulties recorded per language and skill in the last 28 days. */
  difficulties: Partial<Record<Lang, Partial<Record<Skill, number>>>>;
  /** 0 = never, 1 = normal, 2 = favour. */
  preferences: Record<string, number>;
};

const LANGUAGE_COUNT = (minutes: number) => (minutes < 25 ? 1 : minutes < 50 ? 2 : minutes < 100 ? 3 : 4);

/** Deterministic: the same day and history always give the same plan. */
export function buildPlan(input: PlanInput): PlanBlock[] {
  const blocks: PlanBlock[] = [];
  let left = input.minutes;

  if (input.due > 0) {
    const cap = Math.max(5, Math.floor(input.minutes / 4 / 5) * 5);
    const minutes = Math.min(cap, Math.max(5, Math.ceil((input.due * 0.4) / 5) * 5));
    left -= minutes;
    blocks.push({
      id: `${input.day}-review`, language: null, activity: "review", label: "Review, all languages mixed", minutes,
      instruction: "Retrieve before you look. Languages alternate on purpose: switching is part of the exercise.",
      reason: `${input.due} ${input.due === 1 ? "expression is" : "expressions are"} due.`,
      href: "/library/review", hrefLabel: "Begin review", timed: true, status: "open",
    });
  }

  const totalWeight = LANG_ORDER.reduce((s, l) => s + Math.max(0, input.priorities[l] ?? 0), 0);
  if (totalWeight === 0 || left < 5) return blocks;
  const recentTotal = LANG_ORDER.reduce((s, l) => s + (input.recentByLang[l] ?? 0), 0);

  // A language is owed the difference between its share of all time (today included) and what it has received.
  const owed = LANG_ORDER.filter((l) => input.priorities[l] > 0)
    .map((l) => ({ l, owed: (input.priorities[l] / totalWeight) * (recentTotal + left) - (input.recentByLang[l] ?? 0) }))
    .sort((a, b) => b.owed - a.owed);
  const chosen = owed.slice(0, Math.min(LANGUAGE_COUNT(input.minutes), Math.floor(left / 5))).filter((x, i) => i === 0 || x.owed > 2);

  const allotments = share(left, chosen.map((c) => Math.max(c.owed, 1)));
  chosen.forEach(({ l }, i) => blocks.push(...languageBlocks(l, allotments[i]!, input, new Set(blocks.map((b) => b.activity)))));
  return blocks;
}

/** Split minutes in proportion to weights, in steps of five, at least five each, summing exactly. */
function share(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map((w) => Math.max(5, Math.round((total * w) / sum / 5) * 5));
  let diff = total - out.reduce((a, b) => a + b, 0);
  while (diff !== 0) {
    if (diff > 0) { out[0]! += diff; diff = 0; continue; }
    const largest = out.indexOf(Math.max(...out));
    const step = Math.min(5, -diff);
    out[largest]! -= step;
    diff += step;
  }
  return out;
}

function languageBlocks(l: Lang, minutes: number, input: PlanInput, today: Set<string>): PlanBlock[] {
  const picks: ActivityDef[] = [];
  const count = minutes >= 45 ? 3 : minutes >= 20 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const next = pick(l, Math.floor(minutes / count), input, picks, today);
    if (next) picks.push(next);
  }
  if (!picks.length) return [];
  return share(minutes, picks.map((p) => (p.min + p.max) / 2)).map((m, i) => {
    const a = picks[i]!;
    return {
      id: `${input.day}-${l}-${a.key}`, language: l, activity: a.key, label: a.label, minutes: m, instruction: a.instruction,
      reason: reason(l, a, input), href: a.href?.(l), hrefLabel: a.hrefLabel, timed: a.timed ?? false, status: "open" as const,
    };
  });
}

function neglect(l: Lang, skill: Skill, input: PlanInput) {
  const focus = LANGUAGES[l].focus;
  const focusTotal = Object.values(focus).reduce((a, b) => a + b, 0);
  const recent = input.recentBySkill[l] ?? {};
  const recentTotal = Object.values(recent).reduce((a, b) => a + b, 0);
  const wanted = (focus[skill] ?? 0) / focusTotal;
  const got = recentTotal ? (recent[skill] ?? 0) / recentTotal : 0;
  return { wanted, got, factor: Math.max(0.15, 1 + (wanted - got) * 3) };
}

function pick(l: Lang, minutes: number, input: PlanInput, already: ActivityDef[], today: Set<string>): ActivityDef | undefined {
  const scored = ACTIVITIES
    .filter((a) => !already.includes(a) && (!a.langs || a.langs.includes(l)) && (LANGUAGES[l].focus[a.skill] ?? 0) > 0)
    .filter((a) => (input.preferences[a.key] ?? 1) > 0)
    .map((a) => {
      let score = LANGUAGES[l].focus[a.skill]! * neglect(l, a.skill, input).factor * (input.preferences[a.key] ?? 1);
      const difficulties = input.difficulties[l]?.[a.skill] ?? 0;
      score *= 1 + Math.min(difficulties, 10) / 10;
      if (minutes < a.min) score *= 0.3;
      if (already.some((p) => p.side === a.side)) score *= 0.4; // pair understanding with production
      if (today.has(a.key)) score *= 0.5; // vary the exercise across the day's languages
      const last = input.lastPlanned[`${l}:${a.key}`];
      if (last) {
        const gap = (Date.parse(input.day) - Date.parse(last)) / 86_400_000;
        if (gap >= 0) score *= Math.min(1, 0.25 + gap * 0.15);
      }
      return { a, score };
    })
    .sort((x, y) => y.score - x.score);
  return scored[0]?.a;
}

function reason(l: Lang, a: ActivityDef, input: PlanInput): string {
  const difficulties = input.difficulties[l]?.[a.skill] ?? 0;
  if (difficulties >= 3) return `${difficulties} difficulties noted here in the last four weeks.`;
  const { wanted, got } = neglect(l, a.skill, input);
  const hasHistory = (input.recentByLang[l] ?? 0) > 0;
  if (hasHistory && got < wanted * 0.6) return "Under-practised relative to its importance for this language.";
  if (!hasHistory) return `No ${LANGUAGES[l].name} was recorded in the four weeks before today.`;
  return `${LANGUAGES[l].name} is owed time under your current priorities.`;
}
