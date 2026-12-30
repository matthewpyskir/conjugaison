import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/forms";
import { dateText, Field, langFrom, LangTabs, PageHead, Section, type Search } from "@/components/ui";
import { ExpressionView } from "@/components/expression-view";
import { checkExpression } from "@/lib/actions/practice";
import { aiStatus } from "@/lib/ai";
import { ExpressionResult } from "@/lib/ai/expression";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { schema } from "@/lib/db";
import { LANGUAGES } from "@/lib/languages";

export const metadata = { title: "Expression laboratory" };
/** Seconds a hosted server may wait for the model. */
export const maxDuration = 120;
export default async function Expression({ searchParams }: { searchParams: Search }) {
  const lang = langFrom((await searchParams).lang) ?? "uk";
  const db = await authedDb();
  const [ai, settings, rows] = await Promise.all([
    aiStatus(db), getSettings(db), db.select().from(schema.expressionChecks).where(eq(schema.expressionChecks.language, lang)).orderBy(desc(schema.expressionChecks.createdAt)).limit(15),
  ]);
  const checks = rows.flatMap((r) => { const p = ExpressionResult.safeParse(r.result); return p.success ? [{ ...r, result: p.data }] : []; });
  return (
    <div className="stack wide">
      <PageHead title="Expression laboratory">Not only whether it is correct, but who you sound like when you say it.</PageHead>
      <LangTabs base="/laboratory/expression" current={lang} />
      {ai.configured ? (
        <ActionForm key={lang} action={checkExpression} submit="Examine">
          <input type="hidden" name="language" value={lang} />
          <Field label={`A sentence in ${LANGUAGES[lang].name}, or an idea in English`}><textarea name="text" required maxLength={1500} rows={4} spellCheck={false} /></Field>
          <Field label="To whom, and in what situation" hint="Optional, but it changes the answer."><input name="intent" maxLength={300} placeholder="A toast at dinner; an email to a ministry" /></Field>
          <p className="small soft">Usually takes under a minute. Estimated AI spending this month: ${ai.spent.toFixed(2)} of ${ai.budget.toFixed(2)}.</p>
        </ActionForm>
      ) : (
        <div className="notice stack tight"><h2>Waiting for an AI key</h2><p>This room asks a language model for its judgement, so it does nothing until a key is configured. The steps are in <Link href="/settings#ai">Settings</Link>.</p></div>
      )}
      {checks.map((c, i) => (
        <Section key={c.id} title={i === 0 ? "Latest" : dateText(c.createdAt, settings.timezone)} aside={i === 0 ? dateText(c.createdAt, settings.timezone) : undefined}>
          <p className="context pre" lang={lang}>{c.input}</p>
          {i === 0 ? <ExpressionView result={c.result} language={lang} /> : <details><summary>Show the analysis</summary><ExpressionView result={c.result} language={lang} /></details>}
          <p className="small soft">An AI model’s judgement ({c.model}). It can be wrong; a mistaken finding can be dismissed under <Link href={`/progress?lang=${lang}#evidence`}>Progress</Link>.</p>
        </Section>
      ))}
    </div>
  );
}
