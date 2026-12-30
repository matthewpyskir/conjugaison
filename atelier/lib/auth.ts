import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { rawDb, type Db } from "@/lib/db";
import { env } from "@/lib/env";
import { verifySession } from "@/lib/passphrase";

export const COOKIE = "atelier_session";
export const SESSION_MS = 90 * 24 * 60 * 60 * 1000;

export const authConfigured = () => env.passphraseHash() !== "" && env.sessionSecret().length >= 32;

export async function isSignedIn() {
  return verifySession((await cookies()).get(COOKIE)?.value, env.sessionSecret(), env.passphraseHash());
}

/** The only door to personal data: every page, action and route obtains its database here. */
export async function authedDb(): Promise<Db> {
  if (!(await isSignedIn())) redirect("/sign-in");
  return rawDb();
}
