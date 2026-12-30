import { ActionButton, ActionForm } from "@/components/forms";
import { dateText, Field, LangSelect, Later, PageHead, Section } from "@/components/ui";
import { PERSONAS } from "@/content/personas";
import { addFieldNote, dismissObservation } from "@/lib/actions/practice";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { listObservations } from "@/lib/data/evidence";
import { CATEGORY_LABEL, LANGUAGES, langName, SOURCE_LANGS, type Category } from "@/lib/languages";

export const metadata = { title: "Conversation" };
const KINDS: Category[] = ["gap", "lexis", "collocation", "grammar", "register", "interference", "pronunciation", "overuse"];
export default async function Conversation() {
  const db = await authedDb();
  const [settings, notes] = await Promise.all([getSettings(db), listObservations(db, { sourceType: "field", limit: 30 })]);
  return (
    <div className="stack wide">
      <PageHead title="Conversation">The sentence you could not finish is the best lesson of the day. Write it down while you still remember wanting to say it.</PageHead>
      <Section title="After a real conversation">
        <ActionForm action={addFieldNote} submit="Note it">
          <div className="fields">
            <Field label="Language"><LangSelect value="uk" /></Field>
            <Field label="What happened"><select name="category">{KINDS.map((k) => <option key={k} value={k}>{CATEGORY_LABEL[k]}</option>)}</select></Field>
            <Field label="What you wanted to say" hint="In English is fine." full><textarea name="intended" required maxLength={1000} rows={2} /></Field>
            <Field label="What you said instead" full><input name="said" maxLength={1000} /></Field>
            <Field label="A better way of saying it" hint="Ask someone, or return and complete it as a new note later." full><input name="better" maxLength={300} /></Field>
            <Field label="Interference from" hint="Only if you noticed it."><select name="from" defaultValue=""><option value="">None noticed</option>{SOURCE_LANGS.map((l) => <option key={l} value={l}>{langName(l)}</option>)}</select></Field>
          </div>
          <label className="check"><input type="checkbox" name="learn" /><span>Add the better version to my lexicon and practise producing it</span></label>
        </ActionForm>
      </Section>
      <Section title="Notes" aside={notes.length ? "most recent first" : undefined}>
        {notes.length ? <ul className="list">{notes.map((n) => (
          <li key={n.id} className="stack tight">
            <p>{n.note}</p>
            {n.excerpt && <p className="soft">You said: <span className="foreign" lang={n.language}>{n.excerpt}</span></p>}
            {n.correction && <p>Better: <span className="foreign" lang={n.language}>{n.correction}</span></p>}
            <div className="row small soft"><span>{LANGUAGES[n.language].name}, {CATEGORY_LABEL[n.category].toLowerCase()}, {dateText(n.createdAt, settings.timezone)}</span><ActionButton action={dismissObservation.bind(null, n.id)} confirm="Remove this note?">Remove</ActionButton></div>
          </li>))}</ul> : <p className="soft">No notes yet.</p>}
      </Section>
      <Section title="The society">
        <Later phase={2} title="Recurring conversation partners">These ten people are defined; you cannot talk to them yet.</Later>
        <ul className="columns halves" style={{ gap: "1.4rem 3rem" }}>{PERSONAS.map((p) => (
          <li key={p.id} className="stack tight"><h3 lang={p.language}>{p.name}</h3><p className="small soft">{LANGUAGES[p.language].name}. {p.occupation}, {p.age}, <span lang={p.language}>{p.place}</span>.</p><p className="small">{p.temperament}</p></li>))}</ul>
      </Section>
    </div>
  );
}
