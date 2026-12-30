// Creates .env.local with a hashed passphrase and a random session secret. Safe to run again: other lines are kept.
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import readline from "node:readline/promises";

const FILE = ".env.local";
let passphrase = process.env.ATELIER_NEW_PASSPHRASE;
if (!passphrase) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log("\nPolyglot Atelier: first-time setup\n");
  passphrase = await rl.question("Choose a passphrase (12 characters or more; four random words work well): ");
  rl.close();
}
if (passphrase.trim() !== passphrase || [...passphrase].length < 12) {
  console.error("\nThe passphrase needs at least 12 characters, with no space at either end. Nothing was changed.");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
const hash = `${salt}:${scryptSync(passphrase.normalize("NFKC"), salt, 64).toString("hex")}`;

const existing = fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8") : "";
const value = (key) => existing.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1];
const values = { ATELIER_PASSPHRASE_HASH: hash, ATELIER_SESSION_SECRET: value("ATELIER_SESSION_SECRET") || randomBytes(32).toString("hex") };
const kept = existing.split("\n").filter((l) => l.trim() && !Object.keys(values).some((k) => l.startsWith(`${k}=`)));
fs.writeFileSync(FILE, [...kept, ...Object.entries(values).map(([k, v]) => `${k}=${v}`), ""].join("\n"), { mode: 0o600 });

console.log(`\nSaved to ${FILE}. The passphrase itself is not stored anywhere: keep it in a password manager.`);
console.log("Next: npm run dev, then open http://localhost:3000\n");
