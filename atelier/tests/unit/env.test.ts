import { afterEach, expect, it, vi } from "vitest";
import { env } from "@/lib/env";
import { verifyPassphrase } from "@/lib/passphrase";

afterEach(() => vi.unstubAllEnvs());
const set = (v: Record<string, string>) => { for (const k of ["ATELIER_PASSPHRASE", "ATELIER_PASSPHRASE_HASH", "ATELIER_SESSION_SECRET", "DATABASE_URL"]) vi.stubEnv(k, v[k] ?? ""); };

it("works from a passphrase alone, identically on every server", () => {
  set({ ATELIER_PASSPHRASE: "four random words", DATABASE_URL: "postgres://a" });
  expect(verifyPassphrase("four random words", env.passphraseHash())).toBe(true);
  expect(verifyPassphrase("four random word", env.passphraseHash())).toBe(false);
  const secret = env.sessionSecret();
  expect(secret).toHaveLength(64);
  expect(env.sessionSecret()).toBe(secret);
});
it("stays closed without a usable passphrase", () => {
  set({});
  expect([env.passphraseHash(), env.sessionSecret(), env.passphraseTooShort()]).toEqual(["", "", false]);
  set({ ATELIER_PASSPHRASE: "short" });
  expect([env.passphraseHash(), env.sessionSecret(), env.passphraseTooShort()]).toEqual(["", "", true]);
});
