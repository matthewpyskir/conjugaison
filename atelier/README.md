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

## Put it online, for iPhone and computer

[**Deploy to Vercel**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmatthewpyskir%2Fconjugaison%2Ftree%2Fmain%2Fatelier&project-name=polyglot-atelier&repository-name=polyglot-atelier&env=ATELIER_PASSPHRASE&envDescription=Choose%20a%20passphrase%20of%20at%20least%2012%20characters.%20You%20will%20type%20it%20to%20open%20the%20atelier.&products=%5B%7B%22type%22%3A%22integration%22%2C%22group%22%3A%22postgres%22%7D%5D)

1. Continue with GitHub, and keep the new repository private.
2. When asked for a database, choose **Neon** and its free plan.
3. Enter a passphrase of at least 12 characters as `ATELIER_PASSPHRASE`, and deploy.
4. Open the address Vercel gives you. On an iPhone, open it in Safari, tap Share, then **Add to Home Screen**.

Check the current terms of both free plans. Changing the passphrase means editing that variable in Vercel and deploying again; your data is not affected.

To move data between copies, download a backup from one and restore it in the other. Vercel refuses uploads above about 4.5 MB; restore a larger backup from your own computer, with `DATABASE_URL` in `.env.local` set to the hosted database.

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
