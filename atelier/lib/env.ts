import "server-only";
import { createHash } from "node:crypto";
import { hashPassphrase } from "@/lib/passphrase";

export const MIN_PASSPHRASE = 12;
let derived: { from: string; hash: string } | undefined;

/** Hosted copies may give the passphrase itself (ATELIER_PASSPHRASE); `npm run setup` stores only a hash. */
function passphraseHash(): string {
  if (process.env.ATELIER_PASSPHRASE_HASH) return process.env.ATELIER_PASSPHRASE_HASH;
  const plain = process.env.ATELIER_PASSPHRASE ?? "";
  if ([...plain].length < MIN_PASSPHRASE) return "";
  if (derived?.from !== plain) {
    // Every server instance must arrive at the same value, so the salt cannot be random.
    const salt = createHash("sha256").update(`atelier-salt:${databaseUrl()}:${plain}`).digest("hex").slice(0, 32);
    derived = { from: plain, hash: hashPassphrase(plain, salt) };
  }
  return derived.hash;
}

const databaseUrl = () => process.env.DATABASE_URL ?? "";

/** Read at call time so tests and hosted environments can change values without a rebuild. */
export const env = {
  passphraseHash,
  /** Without an explicit secret, one is derived from the slow passphrase hash and the database password. */
  sessionSecret: () => process.env.ATELIER_SESSION_SECRET || (process.env.ATELIER_PASSPHRASE && passphraseHash() ? createHash("sha256").update(`atelier-session:${databaseUrl()}:${passphraseHash()}`).digest("hex") : ""),
  passphraseTooShort: () => Boolean(process.env.ATELIER_PASSPHRASE) && passphraseHash() === "",
};
