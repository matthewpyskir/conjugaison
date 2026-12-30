import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import { LANG_ORDER, type Kind, type Lang, type Register, type Stage } from "@/lib/languages";
import { deriveStage } from "@/lib/domain/stages";
import { interleave } from "@/lib/domain/srs";
import { cloze, termKey } from "@/lib/domain/text";
import { dayIn } from "@/lib/domain/dates";

const { lexiconItems: items, cards, lexiconEvents: events } = schema;
/** Works inside or outside a transaction. */
type Conn = Pick<Db, "select" | "insert" | "update" | "delete">;

export type NewItem = {
  language: Lang; term: string; kind?: Kind; register?: Register; definition?: string; translation?: string; examples?: string[];
  grammar?: string; related?: string[]; cue?: string; contextText?: string; contextSource?: string; source?: string;
  /** Already understood: begin with production instead of recognition. */
  known?: boolean;
};

/** Add an expression, or record a further encounter if it is already there. */
export async function addItem(db: Conn, v: NewItem): Promise<{ id: string; created: boolean }> {
  const { known, ...values } = v;
  const term = values.term.normalize("NFC").trim().replace(/\s+/g, " ");
  const [row] = await db.insert(items).values({ ...values, term, termKey: termKey(term) }).onConflictDoNothing().returning({ id: items.id });
  const encounter = { kind: "encounter" as const, response: values.contextText ?? "", sourceType: values.source ?? "manual" };
  if (row) {
    await db.insert(cards).values({ itemId: row.id, mode: known ? "productive" : "receptive" });
    await db.insert(events).values({ itemId: row.id, ...encounter });
    return { id: row.id, created: true };
  }
  const [existing] = await db.select({ id: items.id }).from(items).where(and(eq(items.language, v.language), eq(items.termKey, termKey(term))));
  await db.update(items).set({ archived: false }).where(eq(items.id, existing!.id));
  await db.insert(events).values({ itemId: existing!.id, ...encounter });
  return { id: existing!.id, created: false };
}

/** Recompute the cached stage from the complete history. */
export async function refreshStage(db: Conn, itemId: string, timezone: string | null): Promise<Stage> {
  const history = await db.select({ kind: events.kind, outcome: events.outcome, createdAt: events.createdAt }).from(events).where(eq(events.itemId, itemId));
  const stage = deriveStage(history, (d) => dayIn(timezone, d));
  await db.update(items).set({ stage }).where(eq(items.id, itemId));
  return stage;
}

export async function listItems(db: Db, f: { language?: Lang; stage?: Stage; q?: string; limit?: number }) {
  const like = f.q ? `%${f.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = and(
    eq(items.archived, false),
    f.language ? eq(items.language, f.language) : undefined,
    f.stage ? eq(items.stage, f.stage) : undefined,
    like ? or(ilike(items.term, like), ilike(items.translation, like), ilike(items.definition, like)) : undefined,
  );
  const [rows, [total]] = await Promise.all([
    db.select().from(items).where(where).orderBy(desc(items.createdAt), asc(items.term)).limit(f.limit ?? 100),
    db.select({ n: count() }).from(items).where(where),
  ]);
  return { rows, total: total?.n ?? 0 };
}

export async function getItem(db: Db, id: string) {
  const [item] = await db.select().from(items).where(eq(items.id, id));
  if (!item) return null;
  const [c, e] = await Promise.all([
    db.select().from(cards).where(eq(cards.itemId, id)),
    db.select().from(events).where(eq(events.itemId, id)).orderBy(desc(events.createdAt)).limit(100),
  ]);
  return { item, cards: c, events: e };
}

export async function stageCounts(db: Db) {
  const rows = await db.select({ language: items.language, stage: items.stage, n: count() }).from(items).where(eq(items.archived, false)).groupBy(items.language, items.stage);
  const out = Object.fromEntries(LANG_ORDER.map((l) => [l, { untested: 0, recognition: 0, recall: 0, production: 0, internalization: 0 }])) as Record<Lang, Record<Stage, number>>;
  for (const r of rows) out[r.language][r.stage] = r.n;
  return out;
}

export type ReviewCard = {
  cardId: string; itemId: string; language: Lang; exercise: "recognition" | "recall" | "production";
  term: string; kind: Kind; register: Register; definition: string; translation: string; example: string; cloze: string | null; cue: string; grammar: string; isNew: boolean;
};

const SESSION_MAX = 30;

/** Cards due now plus today's remaining allowance of new ones, with languages alternating. */
export async function reviewQueue(db: Db, o: { newPerDay: number; timezone: string | null; language?: Lang; now?: Date }) {
  const now = o.now ?? new Date();
  const scope = and(eq(items.archived, false), o.language ? eq(items.language, o.language) : undefined);
  const recent = await db.select({ at: cards.introducedAt }).from(cards).where(and(isNotNull(cards.introducedAt), eq(cards.mode, "receptive"), gte(cards.introducedAt, new Date(now.getTime() - 48 * 3600e3))));
  const usedToday = recent.filter((r) => dayIn(o.timezone, r.at!) === dayIn(o.timezone, now)).length;
  const allowance = Math.max(0, o.newPerDay - usedToday);

  const started = or(isNotNull(cards.introducedAt), eq(cards.mode, "productive"));
  const [due, [dueCount], fresh] = await Promise.all([
    db.select({ card: cards, item: items }).from(cards).innerJoin(items, eq(items.id, cards.itemId)).where(and(scope, started, lte(cards.due, now))).orderBy(asc(cards.due)).limit(SESSION_MAX),
    db.select({ n: count() }).from(cards).innerJoin(items, eq(items.id, cards.itemId)).where(and(scope, started, lte(cards.due, now))),
    db.select({ card: cards, item: items }).from(cards).innerJoin(items, eq(items.id, cards.itemId))
      .where(and(scope, sql`${cards.introducedAt} is null`, eq(cards.mode, "receptive"))).orderBy(asc(items.createdAt)).limit(allowance),
  ]);
  const queue: ReviewCard[] = [...due, ...fresh].slice(0, SESSION_MAX).map(({ card, item }) => {
    const example = item.examples[0] || item.contextText;
    const advanced = item.stage === "recall" || item.stage === "production" || item.stage === "internalization";
    return {
      cardId: card.id, itemId: item.id, language: item.language, term: item.term, kind: item.kind, register: item.register,
      exercise: card.mode === "receptive" ? "recognition" : advanced ? "production" : "recall",
      definition: item.definition, translation: item.translation, example, cloze: example ? cloze(example, item.term, item.language) : null,
      cue: item.cue, grammar: item.grammar, isNew: card.introducedAt === null,
    };
  });
  return { queue: interleave(queue, (c) => c.language), total: (dueCount?.n ?? 0) + fresh.length };
}

/** Success at understanding against success at producing, from graded reviews. The central measurement of the app. */
export async function reviewSuccess(db: Db, since: Date) {
  const rows = await db.select({
    language: items.language, kind: events.kind, n: count(),
    ok: sql<number>`count(*) filter (where ${events.outcome} = 'success')`.mapWith(Number),
  }).from(events).innerJoin(items, eq(items.id, events.itemId))
    .where(and(inArray(events.kind, ["recognition", "recall", "production"]), gte(events.createdAt, since))).groupBy(items.language, events.kind);
  const out = Object.fromEntries(LANG_ORDER.map((l) => [l, { understood: 0, understoodOf: 0, produced: 0, producedOf: 0 }])) as Record<Lang, { understood: number; understoodOf: number; produced: number; producedOf: number }>;
  for (const r of rows) {
    const t = out[r.language];
    if (r.kind === "recognition") { t.understood += r.ok; t.understoodOf += r.n; } else { t.produced += r.ok; t.producedOf += r.n; }
  }
  return out;
}

export async function activeTerms(db: Db, language: Lang) {
  return db.select({ id: items.id, term: items.term, translation: items.translation, definition: items.definition }).from(items).where(and(eq(items.language, language), eq(items.archived, false)));
}
