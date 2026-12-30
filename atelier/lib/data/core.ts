import "server-only";
import { asc, eq, gte } from "drizzle-orm";
import { schema, type Db } from "@/lib/db";
import { dayIn } from "@/lib/domain/dates";

export async function getSettings(db: Db) {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  if (!row) throw new Error("Settings are missing.");
  return row;
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;
export const today = (s: Pick<Settings, "timezone">) => dayIn(s.timezone);

export async function upcomingMilestones(db: Db, from: string) {
  return db.select().from(schema.milestones).where(gte(schema.milestones.day, from)).orderBy(asc(schema.milestones.day));
}
