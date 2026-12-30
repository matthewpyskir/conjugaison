import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { authedDb } from "@/lib/auth";
import { getSettings, type Settings } from "@/lib/data/core";
import type { Db } from "@/lib/db";
import { KINDS, LANGS, REGISTERS, SKILLS, SOURCE_LANGS, CATEGORIES } from "@/lib/languages";

export type Result<T = object> = ({ ok: true; message?: string } & T) | { ok: false; error: string };

/** A failure whose message is written for the reader of the screen. */
export class Refusal extends Error {}

/** Every action: check the session, validate, run, refresh the pages, and turn failures into readable messages. */
export async function run<S extends z.ZodType, T extends object>(
  schema: S, input: unknown, work: (v: z.infer<S>, db: Db, settings: Settings) => Promise<T & { message?: string }>, opts: { refresh?: boolean } = {},
): Promise<Result<T>> {
  const db = await authedDb();
  const parsed = schema.safeParse(input instanceof FormData ? Object.fromEntries([...new Set(input.keys())].map((k) => [k, input.get(k)])) : input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  try {
    const value = await work(parsed.data, db, await getSettings(db));
    if (opts.refresh !== false) revalidatePath("/", "layout");
    return { ok: true, ...value };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof Refusal) {
      // A refused request may still have left a record, such as the cost of a declined AI call.
      if (opts.refresh !== false) revalidatePath("/", "layout");
      return { ok: false, error: e.message };
    }
    console.error(e);
    return { ok: false, error: "Something went wrong and nothing was saved. Please try again." };
  }
}

const text = (max: number) => z.string().trim().max(max, `Please keep this under ${max.toLocaleString("en")} characters.`);
export const f = {
  lang: z.enum(LANGS, "Choose a language."),
  skill: z.enum(SKILLS, "Choose a skill."),
  kind: z.enum(KINDS).default("word"),
  register: z.enum(REGISTERS).default("neutral"),
  category: z.enum(CATEGORIES),
  source: z.preprocess((v) => (v === "" ? undefined : v), z.enum(SOURCE_LANGS).optional()),
  required: (label: string, max = 300) => text(max).min(1, `${label} is required.`),
  optional: (max = 2000) => text(max).default(""),
  url: text(2000).refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), "The link must begin with http:// or https://").default(""),
  minutes: z.coerce.number("Enter the minutes as a number.").min(1, "Enter at least one minute.").max(600, "That is more than ten hours. Please check it."),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.").refine((d) => !Number.isNaN(Date.parse(d)), "Choose a real date."),
  id: z.string().min(1).max(64),
  uuid: z.uuid(),
  checkbox: z.preprocess((v) => v === "on" || v === true, z.boolean()),
};
