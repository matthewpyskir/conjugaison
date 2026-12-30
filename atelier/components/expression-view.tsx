import { ActionButton } from "@/components/forms";
import { saveNewItem } from "@/lib/actions/lexicon";
import type { ExpressionResult } from "@/lib/ai/expression";
import { CATEGORY_LABEL, langName, type Lang } from "@/lib/languages";

const VERDICT = { natural: "Natural", correct_but_unnatural: "Correct, but not what a native speaker would say", contains_errors: "Contains errors" };
export function ExpressionView({ result: r, language }: { result: ExpressionResult; language: Lang }) {
  return (
    <div className="stack wide">
      <div className="stack"><h3>{VERDICT[r.verdict]}</h3><p>{r.summary}</p><p className="target" style={{ fontSize: "1.5rem" }} lang={language}>{r.correction}</p><p><strong>How you come across.</strong> {r.impression}</p></div>
      {r.issues.length > 0 && <div className="stack tight"><h3>Findings</h3><ul className="list">{r.issues.map((i, n) => (
        <li key={n} className="stack tight"><p className="foreign" lang={language}><s>{i.excerpt}</s> {i.correction}</p><p>{i.explanation}</p><p className="small soft">{CATEGORY_LABEL[i.category]}: {i.pattern}{i.interference_from ? `. Possible interference from ${langName(i.interference_from)}` : ""}</p></li>))}</ul></div>}
      {r.alternatives.length > 0 && <div className="stack tight"><h3>Other registers</h3><ul className="list">{r.alternatives.map((a, n) => <li key={n} className="stack tight"><p className="foreign" lang={language}>{a.text}</p><p className="small"><strong>{a.register[0]!.toUpperCase() + a.register.slice(1)}.</strong> {a.note}</p></li>)}</ul></div>}
      {r.useful.length > 0 && <div className="stack tight"><h3>Worth keeping</h3><ul className="list">{r.useful.map((u, n) => (
        <li key={n} className="row between"><span><span className="foreign" lang={language}>{u.term}</span> <span className="soft">{u.translation}</span></span>
          <ActionButton className="link" action={saveNewItem.bind(null, { language, term: u.term, translation: u.translation, definition: u.definition, register: u.register, examples: u.example, cue: u.cue, kind: "collocation", source: "expression" })}>Add to lexicon</ActionButton></li>))}</ul></div>}
    </div>
  );
}
