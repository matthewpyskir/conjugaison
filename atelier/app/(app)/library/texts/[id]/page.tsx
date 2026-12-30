import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/forms";
import { Reader } from "@/components/reader";
import { Field, safeUrl, Section } from "@/components/ui";
import { deleteText, finishText } from "@/lib/actions/study";
import { authedDb } from "@/lib/auth";
import { activeTerms } from "@/lib/data/lexicon";
import { schema } from "@/lib/db";
import { segment, tokenise } from "@/lib/domain/text";

export const metadata = { title: "Reading" };
export default async function TextPage({ params }: { params: Promise<{ id: string }> }) {
  const db = await authedDb();
  const [t] = await db.select().from(schema.texts).where(eq(schema.texts.id, (await params).id));
  if (!t) notFound();
  const terms = await activeTerms(db, t.language);
  const paragraphs = t.body.split(/\n\s*\n|\r?\n/).map((p) => p.trim()).filter(Boolean).map((p) => segment(p, terms, t.language));
  const words = tokenise(t.body, t.language).length, url = safeUrl(t.sourceUrl);
  return (
    <article className="stack wide">
      <header className="head"><h1 lang={t.language}>{t.title}</h1><p className="small soft">{t.author ? `${t.author}. ` : ""}{words.toLocaleString("en")} words. {url && <a href={url} target="_blank" rel="noreferrer">Source</a>}</p></header>
      <Reader language={t.language} title={t.title} paragraphs={paragraphs} />
      <Section title="When you have finished">
        <p>Close the text and say aloud, in two sentences, what it claims and why. Then record the time.</p>
        <ActionForm action={finishText} submit="Record as read"><input type="hidden" name="id" value={t.id} /><div style={{ maxWidth: "8rem" }}><Field label="Minutes"><input name="minutes" type="number" inputMode="numeric" min={1} max={600} required defaultValue={Math.max(1, Math.round(words / 150))} /></Field></div></ActionForm>
      </Section>
      <div><ActionButton action={deleteText.bind(null, t.id)} confirm="Delete this text? Expressions taken from it are kept.">Delete this text</ActionButton></div>
    </article>
  );
}
