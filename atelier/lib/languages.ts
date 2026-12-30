/** Fixed vocabulary of the application: languages, skills, stages, registers. */

export const LANGS = ["uk", "ru", "es", "fr", "pl"] as const;
export type Lang = (typeof LANGS)[number];

export const SKILLS = [
  "speaking", "listening", "reading", "writing",
  "pronunciation", "active_vocabulary", "grammatical_spontaneity", "register",
] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABEL: Record<Skill, string> = {
  speaking: "Speaking",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  pronunciation: "Pronunciation",
  active_vocabulary: "Active vocabulary",
  grammatical_spontaneity: "Grammatical spontaneity",
  register: "Register",
};

export type LanguageDef = {
  code: Lang;
  name: string;
  endonym: string;
  locale: string;
  model: string;
  role: string;
  objective: string;
  /** Default share of study time, per cent. Editable in Settings. */
  priority: number;
  /** How far each skill matters for this language's objective. Drives the planner. */
  focus: Partial<Record<Skill, number>>;
  /** Starting self-assessment. Replaced as soon as a newer one is recorded. */
  selfAssessment: Partial<Record<Skill, string>>;
};

export const LANGUAGES: Record<Lang, LanguageDef> = {
  es: {
    code: "es", name: "Spanish", endonym: "Español", locale: "es-ES",
    model: "Peninsular Spanish for production; broad comprehension of other varieties",
    role: "Development",
    objective: "Strong B2 to C1 across all four skills, anchored in contemporary Spain: its history, politics, economy and society.",
    priority: 35,
    focus: { listening: 3, speaking: 3, writing: 2, reading: 1.5, active_vocabulary: 2, grammatical_spontaneity: 2, pronunciation: 1 },
    selfAssessment: { reading: "B2", listening: "B1+" },
  },
  fr: {
    code: "fr", name: "French", endonym: "Français", locale: "fr-FR",
    model: "Standard metropolitan French",
    role: "Development",
    objective: "Strong B2 to C1 across all four skills, with DELF B2 as a waypoint and French intellectual life as the material.",
    priority: 35,
    focus: { listening: 3, speaking: 3, writing: 2.5, reading: 2, active_vocabulary: 2, grammatical_spontaneity: 2, pronunciation: 1.5 },
    selfAssessment: { reading: "B1–B2" },
  },
  uk: {
    code: "uk", name: "Ukrainian", endonym: "Українська", locale: "uk-UA",
    model: "Contemporary educated Ukrainian, from formal rhetoric to colloquial speech",
    role: "Refinement",
    objective: "The same personality in Ukrainian as in English: its humour, rhetorical range and spontaneity.",
    priority: 20,
    focus: { speaking: 3, register: 3, active_vocabulary: 3, pronunciation: 2, writing: 2, listening: 1, reading: 1 },
    selfAssessment: { speaking: "B2", writing: "B2", listening: "C1", reading: "C1" },
  },
  ru: {
    code: "ru", name: "Russian", endonym: "Русский", locale: "ru-RU",
    model: "Educated standard; receptive command of slang, professional and political language",
    role: "Maintenance",
    objective: "Superior-level comprehension of sophisticated discussion, institutional terminology and political discourse.",
    priority: 5,
    focus: { listening: 3, reading: 2.5 },
    selfAssessment: { listening: "ACTFL Superior (earlier result)" },
  },
  pl: {
    code: "pl", name: "Polish", endonym: "Polski", locale: "pl-PL",
    model: "Contemporary standard Polish",
    role: "Maintenance",
    objective: "Keep reading and listening alive through Polish history, literature and Central European affairs.",
    priority: 5,
    focus: { reading: 3, listening: 2 },
    selfAssessment: { reading: "B1+" },
  },
};

/** Display order: by priority of attention. */
export const LANG_ORDER: Lang[] = ["es", "fr", "uk", "ru", "pl"];

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);

export const KINDS = ["word", "idiom", "collocation", "formula", "pattern", "proverb", "slang", "professional", "discourse"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_LABEL: Record<Kind, string> = {
  word: "Word", idiom: "Idiom", collocation: "Collocation", formula: "Formulaic construction", pattern: "Grammatical pattern",
  proverb: "Proverb", slang: "Slang", professional: "Professional term", discourse: "Discourse marker",
};

export const REGISTERS = [
  "casual", "colloquial", "neutral", "educated conversational", "professional", "academic", "literary", "rhetorical", "humorous",
] as const;
export type Register = (typeof REGISTERS)[number];

export const STAGES = ["untested", "recognition", "recall", "production", "internalization"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = {
  untested: "Not yet tested", recognition: "Recognition", recall: "Recall", production: "Production", internalization: "Internalization",
};

export const CATEGORIES = [
  "gap", "grammar", "lexis", "collocation", "register", "interference", "orthography", "word_order", "pronunciation", "overuse",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  gap: "Could not say it", grammar: "Grammar", lexis: "Word choice", collocation: "Collocation", register: "Register",
  interference: "Interference", orthography: "Spelling", word_order: "Word order", pronunciation: "Pronunciation", overuse: "Overused expression",
};
/** Interference can come from any of the studied languages or from English. */
export const SOURCE_LANGS = ["en", ...LANGS] as const;
export type SourceLang = (typeof SOURCE_LANGS)[number];
export const langName = (c: string) => (c === "en" ? "English" : isLang(c) ? LANGUAGES[c].name : c);
