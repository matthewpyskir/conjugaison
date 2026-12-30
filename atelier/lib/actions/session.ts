"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { count, gte } from "drizzle-orm";
import { authConfigured, COOKIE, SESSION_MS } from "@/lib/auth";
import { rawDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { createSession, verifyPassphrase } from "@/lib/passphrase";
import type { Result } from "./shared";

const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 10;

export async function signIn(form: FormData): Promise<Result> {
  if (!authConfigured()) return { ok: false, error: "The application has no passphrase yet. Run npm run setup." };
  const passphrase = String(form.get("passphrase") ?? "").slice(0, 500);
  try {
    const db = await rawDb();
    const [recent] = await db.select({ n: count() }).from(schema.loginFailures).where(gte(schema.loginFailures.createdAt, new Date(Date.now() - WINDOW_MS)));
    if ((recent?.n ?? 0) >= MAX_FAILURES) return { ok: false, error: "Too many failed attempts. Try again in a quarter of an hour." };
    if (!verifyPassphrase(passphrase, env.passphraseHash())) {
      await db.insert(schema.loginFailures).values({});
      return { ok: false, error: "That is not the passphrase." };
    }
    await db.delete(schema.loginFailures);
  } catch (e) {
    console.error(e);
    return { ok: false, error: "The database cannot be reached. See the server log for the cause." };
  }
  (await cookies()).set(COOKIE, createSession(env.sessionSecret(), env.passphraseHash(), SESSION_MS), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.ATELIER_INSECURE_COOKIE !== "1", path: "/", maxAge: SESSION_MS / 1000,
  });
  redirect("/");
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
  redirect("/sign-in");
}
