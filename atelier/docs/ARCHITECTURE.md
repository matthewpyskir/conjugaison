# Architecture

## The idea the design serves

Most language software measures recognition and calls it knowledge. This application keeps understanding and producing apart at every level: two review cards for each expression, two success rates, two columns on the dashboard. The gap between them is the main thing it reports.

The second rule is that nothing is asserted without evidence. Judgements about the learner are derived from append-only records, each naming its origin (self, exercise, AI), and each can be dismissed as mistaken.

## Decisions

| Decision | Reason | Cost |
|---|---|---|
| Next.js with server actions | Screens, logic and secrets in one codebase, no separate API to maintain | Tied to one framework |
| PostgreSQL everywhere; embedded (PGlite) without `DATABASE_URL` | No installation at home, the same SQL when hosted, ordinary tools for the next decade | Embedded mode allows one process only |
| One passphrase instead of accounts | One reader. No email, no password reset, no third-party login | Changing it means editing the configuration |
| Plain CSS with tokens instead of Tailwind | One stylesheet of about 200 lines, nothing to upgrade | New screens must reuse its classes |
| FSRS at day level | Best-supported open scheduling algorithm; short in-session repeats do not alter the schedule | – |
| Content in TypeScript files | Drills and tasks are versioned, typed and tested | Editing them needs a commit |

## Layout

```
app/            screens; app/(app) requires a session
components/     interface parts; interactive ones are marked "use client"
content/        drills, writing tasks, opening collections, the cast of characters
lib/domain/     pure logic: planner, stages, scheduling, text matching, metrics
lib/data/       database reads and shared writes
lib/actions/    every change to data: session check, validation, transaction
lib/ai/         provider interface, prompts, budget, learner digest
drizzle/        database migrations, applied automatically at start
```

`authedDb()` in `lib/auth.ts` is the only way screens and actions reach the database, so no page can forget the session check.

## The learner model

- `lexicon_events` holds every encounter, attempt and unprompted use. `deriveStage()` computes the stage from it; the stored stage is a cache.
- `observations` holds difficulties and drill results, grouped by pattern name.
- `assessments` holds opinions (own or an examiner's), never mixed with measurements.
- `samples` holds writing with measured indicators. Tasks sharing a key are comparable over time.

Matching an expression in running text is approximate: it follows shared word beginnings, so it handles regular inflection and misses irregular forms. This is why unprompted use counts only after confirmation.

## The planner

Deterministic, no AI. Each language is owed its share of the last four weeks plus today, less what it received. The most-owed languages are chosen; within each, activities are scored by the skill's importance, its neglect, recorded difficulties, preference and how recently they appeared, and input is paired with output. Tests simulate twelve weeks and check that actual shares stay within four points of the priorities.

## AI

All requests go through `askStructured()`: check key and monthly cap, choose the model for the task, call the provider, validate the reply against a schema, record tokens and cost, including for failures. A new provider implements `AiProvider`. The cap is an estimate checked before each request, so the final request may slightly exceed it.

A request carries `learnerBrief()`, at most 2,500 characters: latest levels, the eight most frequent difficulties, twelve expressions awaiting use. History is never sent.

## Next

**Phase 2.** Tables `conversations`, `messages` and `persona_memories`. A character receives its fixed identity (`content/personas.ts`), a rolling summary, a few relevant memories and the recent turns. Corrections are held back until the end-of-session assessment, which writes to `observations`; expressions used unprompted become `lexicon_events` once confirmed.

**Phase 3.** Audio needs object storage; `samples.medium` already allows speech. Speech recognition gives transcript, speed and pauses. It does not judge pronunciation, and the interface must say so. The newspaper shows only articles retrieved from real sources with dates and links.
