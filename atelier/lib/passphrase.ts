import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** Format "salt:hash", both hex. Same algorithm as scripts/setup.mjs. */
export function hashPassphrase(passphrase: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(passphrase.normalize("NFKC"), salt, 64).toString("hex")}`;
}
export function verifyPassphrase(passphrase: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash || !/^[0-9a-f]{128}$/.test(hash)) return false;
  return timingSafeEqual(scryptSync(passphrase.normalize("NFKC"), salt, 64), Buffer.from(hash, "hex"));
}

const sign = (payload: string, key: string) => createHmac("sha256", key).update(payload).digest("base64url");

/** The passphrase hash is part of the key, so changing the passphrase ends every session. */
export function createSession(secret: string, passphraseHash: string, ttlMs: number, now = Date.now()) {
  const payload = `${now + ttlMs}.${randomBytes(12).toString("base64url")}`;
  return `${payload}.${sign(payload, secret + passphraseHash)}`;
}
export function verifySession(token: string | undefined, secret: string, passphraseHash: string, now = Date.now()) {
  if (!token || secret.length < 32 || !passphraseHash) return false;
  const cut = token.lastIndexOf(".");
  if (cut < 0) return false;
  const payload = token.slice(0, cut);
  const given = Buffer.from(token.slice(cut + 1));
  const expected = Buffer.from(sign(payload, secret + passphraseHash));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  return Number(payload.split(".")[0]) > now;
}
