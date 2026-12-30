import "server-only";
/** Read at call time so tests and hosted environments can change values without a rebuild. */
export const env = {
  passphraseHash: () => process.env.ATELIER_PASSPHRASE_HASH ?? "",
  sessionSecret: () => process.env.ATELIER_SESSION_SECRET ?? "",
};
