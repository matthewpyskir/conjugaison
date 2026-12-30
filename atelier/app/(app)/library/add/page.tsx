import { ActionButton, ActionForm } from "@/components/forms";
import { Field, KindSelect, LangSelect, PageHead, RegisterSelect, Section } from "@/components/ui";
import { STARTERS } from "@/content/starters";
import { addStarters, bulkAdd, saveNewItem } from "@/lib/actions/lexicon";
import { authedDb } from "@/lib/auth";
import { activeTerms } from "@/lib/data/lexicon";
import { termKey } from "@/lib/domain/text";
import { LANG_ORDER, LANGUAGES } from "@/lib/languages";

export const metadata = { title: "Add expressions" };
export default async function Add() {
  const db = await authedDb();
  const starters = await Promise.all(LANG_ORDER.map(async (l) => {
    const have = new Set((await activeTerms(db, l)).map((t) => termKey(t.term)));
    return { l, left: STARTERS.filter((s) => s.language === l && !have.has(termKey(s.term))).length };
  }));
  return (
    <div className="stack wide">
      <PageHead title="Add expressions">Collect phrases rather than words, and the situation in which you met them.</PageHead>
      <Section title="One expression">
        <ActionForm action={saveNewItem} submit="Add">
          <div className="fields">
            <Field label="Expression" full><input name="term" required maxLength={300} spellCheck={false} /></Field>
            <Field label="Language"><LangSelect /></Field><Field label="Kind"><KindSelect value="collocation" /></Field>
            <Field label="Translation"><input name="translation" maxLength={500} /></Field><Field label="Register"><RegisterSelect /></Field>
            <Field label="Example sentence" hint="Containing the expression. It becomes the gap to fill in review." full><textarea name="examples" rows={2} /></Field>
            <Field label="A situation that calls for it" hint="Described without naming the expression. This is what you will be shown when asked to use it." full><input name="cue" maxLength={2000} /></Field>
          </div>
          <label className="check"><input type="checkbox" name="known" /><span>I already understand this. Begin with producing it.</span></label>
          <details><summary>More detail</summary><div className="fields">
            <Field label="Definition in the language" full><textarea name="definition" rows={2} /></Field>
            <Field label="Grammar" full><input name="grammar" placeholder="Government, gender, aspect, mood" /></Field>
            <Field label="Related expressions" hint="One per line." full><textarea name="related" rows={2} /></Field>
            <Field label="Where you met it"><input name="contextSource" maxLength={500} /></Field><Field label="Original sentence"><input name="contextText" /></Field>
          </div></details>
        </ActionForm>
      </Section>
      <Section title="A list">
        <ActionForm action={bulkAdd} submit="Add the list" primary={false}>
          <Field label="Language"><LangSelect /></Field>
          <Field label="One expression per line" hint="Expression ; translation ; example. The example is optional."><textarea name="list" required rows={6} placeholder={"dès lors ; from then on, consequently\nmettre en œuvre ; to implement ; Le plan sera mis en œuvre en mai."} /></Field>
          <label className="check"><input type="checkbox" name="known" /><span>I already understand these. Begin with producing them.</span></label>
        </ActionForm>
      </Section>
      <Section title="Opening collections">
        <p className="small soft">A few idiomatic expressions in each language, to begin with. They were drafted by an AI model and have not been checked by native speakers.</p>
        <ul className="list">{starters.map(({ l, left }) => <li key={l} className="row between"><span>{LANGUAGES[l].name}</span>{left ? <ActionButton className="link" action={addStarters.bind(null, l)}>Add {left} {left === 1 ? "expression" : "expressions"}</ActionButton> : <span className="small soft">Added</span>}</li>)}</ul>
      </Section>
    </div>
  );
}
