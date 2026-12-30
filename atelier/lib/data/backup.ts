import "server-only";
import { getTableColumns, getTableName } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { schema, type Db } from "@/lib/db";

/** Parents before children. Sign-in failures are deliberately left out. */
const TABLES: PgTable[] = [
  schema.settings, schema.lexiconItems, schema.cards, schema.lexiconEvents, schema.observations, schema.assessments, schema.milestones,
  schema.activities, schema.plans, schema.samples, schema.texts, schema.expressionChecks, schema.aiCalls,
];
export const FORMAT = "polyglot-atelier/1";

export async function exportAll(db: Db) {
  const tables: Record<string, unknown[]> = {};
  await db.transaction(async (tx) => {
    for (const t of TABLES) tables[getTableName(t)] = await tx.select().from(t);
  }, { isolationLevel: "repeatable read" });
  return { format: FORMAT, exportedAt: new Date().toISOString(), tables };
}

export class BackupError extends Error {}

/** Replace everything with the contents of a backup. All or nothing: any problem leaves the current data untouched. */
export async function restoreAll(db: Db, raw: unknown): Promise<number> {
  const file = raw as { format?: unknown; tables?: Record<string, unknown> } | null;
  if (!file || typeof file !== "object" || file.format !== FORMAT || !file.tables || typeof file.tables !== "object") throw new BackupError("This is not a Polyglot Atelier backup.");
  const parsed = TABLES.map((t) => {
    const name = getTableName(t);
    const rows = file.tables![name] ?? [];
    if (!Array.isArray(rows)) throw new BackupError(`The section "${name}" is damaged.`);
    return { t, rows: rows.map((r) => reviveRow(t, name, r)) };
  });
  if (parsed[0]!.rows.length !== 1) throw new BackupError("The backup has no settings.");
  try {
    await db.transaction(async (tx) => {
      for (const { t } of [...parsed].reverse()) await tx.delete(t);
      for (const { t, rows } of parsed) for (let i = 0; i < rows.length; i += 200) await tx.insert(t).values(rows.slice(i, i + 200) as never);
    });
  } catch (e) {
    console.error("Restore failed:", e);
    throw new BackupError("The backup contains records the database will not accept. Nothing was changed.");
  }
  return parsed.reduce((n, p) => n + p.rows.length, 0);
}

function reviveRow(t: PgTable, name: string, raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new BackupError(`The section "${name}" is damaged.`);
  const out: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(getTableColumns(t))) {
    const v = (raw as Record<string, unknown>)[key];
    if (v === undefined) continue; // columns added after the backup keep their defaults
    if (column.dataType === "date" && v !== null) {
      const d = new Date(String(v));
      if (Number.isNaN(d.getTime())) throw new BackupError(`The section "${name}" contains an unreadable date.`);
      out[key] = d;
    } else out[key] = v;
  }
  return out;
}
