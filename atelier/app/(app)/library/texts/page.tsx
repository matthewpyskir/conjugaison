import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ActionForm } from "@/components/forms";
import { dateText, Field, langFrom, LangSelect, LangTabs, PageHead, Section, type Search } from "@/components/ui";
import { addText } from "@/lib/actions/study";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { schema } from "@/lib/db";
import { LANGUAGES } from "@/lib/languages";

export const metadata = { title: "Reading room" };
export default async function Texts({ searchParams }: { searchParams: Search }) {
  const lang = langFrom((await searchParams).lang), t = schema.texts;
  const db = await authedDb();
  const [settings, rows] = await Promise.all([getSettings(db), db.select({ id: t.id, language: t.language, title: t.title, author: t.author, finishedAt: t.finishedAt, createdAt: t.createdAt }).from(t).where(lang ? eq(t.language, lang) : undefined).orderBy(desc(t.createdAt)).limit(200)]);
  return (
    <div className="stack wide">
      <PageHead title="Reading room">Paste a text, read it here, and select any phrase to keep it with its sentence.</PageHead>
      <LangTabs base="/library/texts" current={lang} all />
      <Section title="Texts">{rows.length ? <ul className="list">{rows.map((r) => <li key={r.id}><Link className="foreign" lang={r.language} href={`/library/texts/${r.id}`}>{r.title}</Link><br /><span className="small soft">{r.author ? `${r.author}. ` : ""}{LANGUAGES[r.language].name}, {r.finishedAt ? `read ${dateText(r.finishedAt, settings.timezone)}` : "unread"}</span></li>)}</ul> : <p className="soft">No texts here yet.</p>}</Section>
      <Section title="Add a text">
        <ActionForm key={lang} action={addText} submit="Open it">
          <div className="fields">
            <Field label="Title" full><input name="title" required maxLength={300} /></Field>
            <Field label="Language"><LangSelect value={lang} /></Field><Field label="Author"><input name="author" maxLength={300} /></Field>
            <Field label="Source link" full><input name="sourceUrl" type="url" placeholder="https://" /></Field>
            <Field label="Text" hint="For your own study. Fetching from a link, documents and transcripts arrive in phase 3." full><textarea name="body" required rows={10} maxLength={200000} /></Field>
          </div>
        </ActionForm>
      </Section>
    </div>
  );
}
