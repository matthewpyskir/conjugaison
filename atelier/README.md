# Polyglot Atelier

A private study for Ukrainian, Russian, Spanish, French and Polish. One reader, one passphrase, one database.

The design reasoning is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer (the LTS version). Then, in a terminal:

```sh
git clone https://github.com/matthewpyskir/conjugaison.git
cd conjugaison/atelier
npm install          # once
npm run setup        # once: choose your passphrase
npm run build        # once, and again after every update
npm start            # each time
```

Open <http://localhost:3000>. Your data is kept in the folder `data/`, which is never uploaded to GitHub. Stop the program with Ctrl+C.

Download a backup from **Settings** every month. If you forget the passphrase, run `npm run setup` again; your data is not affected.

## Use it on your iPhone

The phone needs a copy that is always online. That takes a hosted application and a hosted database. Vercel and Neon both have free plans that should suffice for one person; check their current terms.

1. **Database.** Create a project at [neon.tech](https://neon.tech). Copy the connection string with *connection pooling switched off* (it begins with `postgresql://`).
2. **Passphrase.** Run `npm run setup` on your computer. It writes two long values to the file `.env.local`.
3. **Application.** At [vercel.com](https://vercel.com), import this repository and set **Root Directory** to `atelier`. Under Environment Variables add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the string from step 1 |
   | `ATELIER_PASSPHRASE_HASH` | from `.env.local` |
   | `ATELIER_SESSION_SECRET` | from `.env.local` |
   | `ANTHROPIC_API_KEY` | optional, see below |

4. Deploy, open the address in Safari, tap Share, then **Add to Home Screen**.

Never put these values in a file that is committed: this repository is public. To move data between copies, download a backup from one and restore it in the other. Vercel refuses uploads above about 4.5 MB; restore a larger backup from your own computer, with `DATABASE_URL` in `.env.local` pointing to the hosted database.

## Turn on the AI features

Only the expression laboratory uses AI so far. Create a key at [platform.claude.com](https://platform.claude.com), add a little credit, and put the key in `.env.local` as `ANTHROPIC_API_KEY=...` (or in Vercel's environment variables). Restart.

- Requests stop once the month's estimated cost reaches `AI_MONTHLY_BUDGET_USD` (10 by default). Set a limit in the Claude Console as well: theirs is the one that binds.
- `AI_MODEL` selects the model. The default is Claude Opus 5.6, for which Anthropic requires 30-day data retention.
- What you type in the laboratory, plus a short digest of your recorded difficulties, is sent to Anthropic. Nothing else leaves your database.

## What works, and what does not yet

| | State |
|---|---|
| Daily programme, priorities, time log | Working |
| Lexicon with separate recognition and production reviews | Working |
| Contrastive drills (54 items, five languages) | Working. Drafted by AI, not checked by native speakers |
| Opening collections (34 expressions) | Working. Drafted by AI, not checked by native speakers |
| Timed writing, archive, side-by-side comparison | Working |
| Reading room: paste a text, capture phrases in context | Working |
| Notes from real conversations, evidence ledger | Working |
| Backup and restore | Working |
| Expression laboratory | Working in tests against a simulated AI service. Not yet run with a real key |
| AI conversation partners, session assessments, generated reading | Phase 2 |
| Voice, shadowing, link and file import, newspaper, debate, scenarios, cultural curriculum | Phase 3 |

## For developers

```sh
npm run dev         # development server
npm run typecheck
npm test            # logic and database tests
npm run test:e2e    # browser tests; needs a build and Playwright
npm run db:generate # after changing lib/db/schema.ts
```

Over plain `http` on an address other than `localhost`, browsers refuse the secure session cookie. For a trusted home network only, `ATELIER_INSECURE_COOKIE=1` permits it.

Fonts: Spectral and Commissioner (SIL Open Font License).
