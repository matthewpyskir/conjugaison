import { sql } from "drizzle-orm";
import { boolean, doublePrecision, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { Category, Kind, Lang, Register, Skill, SourceLang, Stage } from "@/lib/languages";
import type { PlanBlock } from "@/lib/domain/planner";
import type { TextMetrics } from "@/lib/domain/metrics";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const at = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => at("created_at").notNull().defaultNow();
const lang = () => text("language").$type<Lang>().notNull();

/** One row: this is a single-reader application. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  dailyMinutes: integer("daily_minutes").notNull().default(60),
  newPerDay: integer("new_per_day").notNull().default(10),
  /** null until the first visit, when the browser reports it. */
  timezone: text("timezone"),
  priorities: jsonb("priorities").$type<Record<Lang, number>>().notNull(),
  preferences: jsonb("preferences").$type<Record<string, number>>().notNull().default({}),
  updatedAt: at("updated_at").notNull().defaultNow(),
});

export const lexiconItems = pgTable("lexicon_items", {
  id: id(),
  language: lang(),
  term: text("term").notNull(),
  termKey: text("term_key").notNull(),
  kind: text("kind").$type<Kind>().notNull().default("word"),
  definition: text("definition").notNull().default(""),
  translation: text("translation").notNull().default(""),
  register: text("register").$type<Register>().notNull().default("neutral"),
  examples: jsonb("examples").$type<string[]>().notNull().default([]),
  grammar: text("grammar").notNull().default(""),
  related: jsonb("related").$type<string[]>().notNull().default([]),
  /** A situation that calls for the expression without naming it. */
  cue: text("cue").notNull().default(""),
  contextText: text("context_text").notNull().default(""),
  contextSource: text("context_source").notNull().default(""),
  source: text("source").notNull().default("manual"),
  /** Cached result of deriveStage(); lexicon_events is the authority. */
  stage: text("stage").$type<Stage>().notNull().default("untested"),
  archived: boolean("archived").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: at("updated_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("lexicon_language_key").on(t.language, t.termKey), index("lexicon_stage").on(t.language, t.stage)]);

/** Recognition and production are scheduled separately, because they are separate abilities. */
export const cards = pgTable("cards", {
  id: id(),
  itemId: text("item_id").notNull().references(() => lexiconItems.id, { onDelete: "cascade" }),
  mode: text("mode").$type<"receptive" | "productive">().notNull(),
  due: at("due").notNull().defaultNow(),
  stability: doublePrecision("stability").notNull().default(0),
  difficulty: doublePrecision("difficulty").notNull().default(0),
  scheduledDays: integer("scheduled_days").notNull().default(0),
  learningSteps: integer("learning_steps").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  state: integer("state").notNull().default(0),
  lastReview: at("last_review"),
  introducedAt: at("introduced_at"),
}, (t) => [uniqueIndex("cards_item_mode").on(t.itemId, t.mode), index("cards_due").on(t.due)]);

/** Append-only history of every meeting with an expression. */
export const lexiconEvents = pgTable("lexicon_events", {
  id: id(),
  itemId: text("item_id").notNull().references(() => lexiconItems.id, { onDelete: "cascade" }),
  kind: text("kind").$type<"encounter" | "recognition" | "recall" | "production" | "spontaneous">().notNull(),
  outcome: text("outcome").$type<"success" | "partial" | "failure">(),
  rating: integer("rating"),
  response: text("response").notNull().default(""),
  sourceType: text("source_type").notNull().default("review"),
  sourceId: text("source_id"),
  durationMs: integer("duration_ms"),
  createdAt: createdAt(),
}, (t) => [index("events_item").on(t.itemId, t.createdAt), index("events_created").on(t.createdAt)]);

/** Evidence behind the learner model. Nothing about ability is asserted without a row here. */
export const observations = pgTable("observations", {
  id: id(),
  language: lang(),
  skill: text("skill").$type<Skill>().notNull(),
  category: text("category").$type<Category>().notNull(),
  /** Short name of the recurring pattern; rows are grouped by it. */
  pattern: text("pattern").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  correction: text("correction").notNull().default(""),
  note: text("note").notNull().default(""),
  interferenceFrom: text("interference_from").$type<SourceLang>(),
  origin: text("origin").$type<"self" | "exercise" | "ai">().notNull(),
  /** false when the evidence is a success rather than a difficulty. */
  difficulty: boolean("difficulty").notNull().default(true),
  sourceType: text("source_type").notNull(),
  sourceId: text("source_id"),
  dismissed: boolean("dismissed").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("observations_language").on(t.language, t.createdAt)]);

export const assessments = pgTable("assessments", {
  id: id(),
  language: lang(),
  skill: text("skill").$type<Skill>().notNull(),
  basis: text("basis").$type<"self" | "external">().notNull(),
  level: text("level").notNull(),
  note: text("note").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("assessments_language").on(t.language, t.skill, t.createdAt)]);

export const milestones = pgTable("milestones", {
  id: id(),
  language: lang(),
  title: text("title").notNull(),
  day: text("day").notNull(),
  createdAt: createdAt(),
});

export const activities = pgTable("activities", {
  id: id(),
  language: lang(),
  skill: text("skill").$type<Skill>().notNull(),
  type: text("type").notNull(),
  minutes: doublePrecision("minutes").notNull(),
  title: text("title").notNull().default(""),
  url: text("url").notNull().default(""),
  /** Self-reported share understood, 0–100. */
  comprehension: integer("comprehension"),
  notes: text("notes").notNull().default(""),
  origin: text("origin").$type<"timed" | "self">().notNull(),
  day: text("day").notNull(),
  planBlockId: text("plan_block_id"),
  createdAt: createdAt(),
}, (t) => [index("activities_day").on(t.day)]);

export const plans = pgTable("plans", {
  day: text("day").primaryKey(),
  minutes: integer("minutes").notNull(),
  blocks: jsonb("blocks").$type<PlanBlock[]>().notNull(),
  createdAt: createdAt(),
});

export const samples = pgTable("samples", {
  id: id(),
  language: lang(),
  medium: text("medium").$type<"writing" | "speech">().notNull().default("writing"),
  /** Samples sharing a task key are comparable across time. */
  taskKey: text("task_key").notNull(),
  prompt: text("prompt").notNull(),
  body: text("body").notNull(),
  durationSec: integer("duration_sec").notNull(),
  metrics: jsonb("metrics").$type<TextMetrics>().notNull(),
  createdAt: createdAt(),
}, (t) => [index("samples_task").on(t.language, t.taskKey, t.createdAt)]);

export const texts = pgTable("texts", {
  id: id(),
  language: lang(),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  sourceUrl: text("source_url").notNull().default(""),
  body: text("body").notNull(),
  origin: text("origin").$type<"pasted" | "ai">().notNull().default("pasted"),
  finishedAt: at("finished_at"),
  createdAt: createdAt(),
});

export const expressionChecks = pgTable("expression_checks", {
  id: id(),
  language: lang(),
  input: text("input").notNull(),
  intent: text("intent").notNull().default(""),
  result: jsonb("result").$type<unknown>().notNull(),
  model: text("model").notNull(),
  createdAt: createdAt(),
});

export const aiCalls = pgTable("ai_calls", {
  id: id(),
  task: text("task").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  costUsd: doublePrecision("cost_usd").notNull().default(0),
  status: text("status").$type<"ok" | "error">().notNull(),
  error: text("error").notNull().default(""),
  createdAt: createdAt(),
}, (t) => [index("ai_calls_created").on(t.createdAt)]);

/** Failed sign-ins only, for throttling. Excluded from exports. */
export const loginFailures = pgTable("login_failures", {
  id: id(),
  createdAt: createdAt(),
});

export const now = sql`now()`;
