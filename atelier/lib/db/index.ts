import "server-only";
import path from "node:path";
import fs from "node:fs";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";
import { LANGS, LANGUAGES, SKILLS, type Lang } from "@/lib/languages";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/** Open a database, bring its schema up to date and make sure the settings row exists. */
export async function openDatabase(url = process.env.DATABASE_URL, dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), "data", "pg")): Promise<Db> {
  let db: Db;
  if (url) {
    const { Client, Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({ connectionString: url, max: 5 });
    pool.on("error", (e) => console.error("Database connection dropped:", e.message));
    // An advisory lock keeps two starting servers from migrating at once. Such locks need a direct connection,
    // which Neon offers separately from the pooled one.
    const direct = url === process.env.DATABASE_URL ? process.env.DATABASE_URL_UNPOOLED : undefined;
    const client = new Client({ connectionString: direct || url });
    await client.connect();
    try {
      await client.query("select pg_advisory_lock(727401)");
      await migrate(drizzle(client, { schema }), { migrationsFolder: MIGRATIONS });
    } finally {
      await client.query("select pg_advisory_unlock(727401)").catch(() => {});
      await client.end();
    }
    db = drizzle(pool, { schema }) as unknown as Db;
  } else {
    if (process.env.VERCEL) throw new Error("DATABASE_URL is required on a hosted deployment: its disk is erased between requests.");
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    if (dir !== "memory://") fs.mkdirSync(dir, { recursive: true });
    const lite = drizzle(new PGlite(dir), { schema });
    await migrate(lite, { migrationsFolder: MIGRATIONS });
    db = lite as unknown as Db;
  }
  await seed(db);
  return db;
}

/** First run only: default priorities and the preliminary self-assessments. */
async function seed(db: Db) {
  const priorities = Object.fromEntries(LANGS.map((l) => [l, LANGUAGES[l].priority])) as Record<Lang, number>;
  await db.transaction(async (tx) => {
    const created = await tx.insert(schema.settings).values({ id: 1, priorities }).onConflictDoNothing().returning({ id: schema.settings.id });
    if (!created.length) return;
    await tx.insert(schema.assessments).values(
      LANGS.flatMap((language) =>
        SKILLS.flatMap((skill) => {
          const level = LANGUAGES[language].selfAssessment[skill];
          return level ? [{ language, skill, basis: "self" as const, level, note: "Starting estimate" }] : [];
        }),
      ),
    );
  });
}

const holder = globalThis as unknown as { __atelierDb?: Promise<Db> };

/** Unauthenticated access. Only the sign-in flow may use this; everything else goes through lib/auth `authedDb`. */
export function rawDb(): Promise<Db> {
  holder.__atelierDb ??= openDatabase().catch((e) => {
    holder.__atelierDb = undefined; // allow a retry once the cause is fixed
    throw e;
  });
  return holder.__atelierDb;
}

export { schema, sql };
