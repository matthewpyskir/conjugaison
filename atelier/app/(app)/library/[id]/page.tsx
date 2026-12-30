import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/forms";
import { dateText, Field, KindSelect, RegisterSelect, Section } from "@/components/ui";
import { setArchived, updateItem } from "@/lib/actions/lexicon";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { getItem } from "@/lib/data/lexicon";
import { KIND_LABEL, LANGUAGES, STAGE_LABEL } from "@/lib/languages";

export const metadata = { title: "Expression" };
const EVENT = { encounter: "Met", recognition: "Recognition", recall: "Recall", production: "Production", spontaneous: "Used unprompted" };
const OUTCOME = { success: "succeeded", partial: "with difficulty", failure: "failed" };
export default async function Item({ params }: { params: Promise<{ id: string }> }) {
  const db = await authedDb();
  const found = await getItem(db, (await params).id);
  if (!found) notFound();
  const { item: i, cards, events } = found, tz = (await getSettings(db)).timezone;
  const due = (mode: string) => { const c = cards.find((x) => x.mode === mode); return !c ? (mode === "productive" ? "begins once the expression is understood" : "skipped, already understood") : c.introducedAt || mode === "productive" ? dateText(c.due, tz) : "waiting to be introduced"; };
  return (
    <div className="stack wide">
      <header className="head"><h1 lang={i.language}>{i.term}</h1><p className="soft">{LANGUAGES[i.language].name}. {KIND_LABEL[i.kind]}, {i.register}. {STAGE_LABEL[i.stage]}.</p></header>
      <div className="stack">
        {i.translation && <p className="context">{i.translation}</p>}{i.definition && <p className="foreign" lang={i.language}>{i.definition}</p>}
        {i.examples.map((e) => <p key={e} className="foreign soft" lang={i.language}>{e}</p>)}
        {i.grammar && <p>{i.grammar}</p>}{i.related.length > 0 && <p>Related: <span className="foreign" lang={i.language}>{i.related.join("; ")}</span></p>}
        {i.contextText && <p className="small soft">First met in{i.contextSource ? ` ${i.contextSource}` : ""}: <span lang={i.language}>{i.contextText}</span></p>}
        <p className="small soft">Next recognition review: {due("receptive")}. Next production review: {due("productive")}.</p>
      </div>
      <Section title="History">
        <ul className="list">{events.map((e) => <li key={e.id}>{EVENT[e.kind]}{e.outcome ? ` ${OUTCOME[e.outcome]}` : ""} <span className="small soft">{dateText(e.createdAt, tz)}</span>{e.response && <><br /><span className="foreign soft" lang={i.language}>{e.response}</span></>}</li>)}</ul>
      </Section>
      <details><summary>Edit this entry</summary>
        <ActionForm action={updateItem} submit="Save" reset={false}>
          <input type="hidden" name="id" value={i.id} />
          <div className="fields">
            <Field label="Expression" full><input name="term" defaultValue={i.term} required maxLength={300} /></Field>
            <Field label="Kind"><KindSelect value={i.kind} /></Field><Field label="Register"><RegisterSelect value={i.register} /></Field>
            <Field label="Translation" full><input name="translation" defaultValue={i.translation} maxLength={500} /></Field>
            <Field label="Definition" full><textarea name="definition" defaultValue={i.definition} rows={2} /></Field>
            <Field label="Examples" hint="One per line. The first is used in review." full><textarea name="examples" defaultValue={i.examples.join("\n")} rows={3} /></Field>
            <Field label="A situation that calls for it" full><input name="cue" defaultValue={i.cue} /></Field>
            <Field label="Grammar" full><input name="grammar" defaultValue={i.grammar} /></Field>
            <Field label="Related expressions" hint="One per line." full><textarea name="related" defaultValue={i.related.join("\n")} rows={2} /></Field>
            <Field label="Where you met it"><input name="contextSource" defaultValue={i.contextSource} /></Field><Field label="Original sentence"><input name="contextText" defaultValue={i.contextText} /></Field>
          </div>
        </ActionForm></details>
      <div>{i.archived ? <ActionButton action={setArchived.bind(null, { id: i.id, archived: false })}>Return it to the lexicon</ActionButton> : <ActionButton action={setArchived.bind(null, { id: i.id, archived: true })} confirm="Remove it from review? Its history is kept." then="/library">Retire this expression</ActionButton>}</div>
    </div>
  );
}
