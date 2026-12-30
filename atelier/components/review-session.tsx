"use client";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { gradeCard } from "@/lib/actions/lexicon";
import type { ReviewCard } from "@/lib/data/lexicon";
import { compareAnswer, findTerm, cloze, type Verdict } from "@/lib/domain/text";
import { LANGUAGES } from "@/lib/languages";
import { OFFLINE } from "./forms";

type Rating = 1 | 2 | 3 | 4;
type Entry = ReviewCard & { again?: boolean };
const VERDICT: Record<Verdict, string> = {
  exact: "Exactly right.", accents: "Right, apart from the accents.", article: "Right, apart from the article.", close: "Very close: compare the spelling.",
  different: "Not the expression sought. If yours fits just as well, grade yourself accordingly.", empty: "Left blank.",
};
const SUGGEST: Record<Verdict, Rating> = { exact: 3, accents: 2, article: 2, close: 2, different: 1, empty: 1 };
const GRADES: Record<ReviewCard["exercise"], [string, string, string, string]> = {
  recognition: ["No", "Barely", "Yes", "At once"], recall: ["Failed", "With effort", "Recalled", "At once"], production: ["Not used", "Awkwardly", "Naturally", "Effortlessly"],
};

export function ReviewSession({ cards }: { cards: ReviewCard[] }) {
  const [queue, setQueue] = useState<Entry[]>(cards);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const [answer, setAnswer] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tally, setTally] = useState({ understood: 0, understoodOf: 0, produced: 0, producedOf: 0 });
  const started = useRef(0);
  const eventId = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const card = queue[at];

  useEffect(() => { started.current = performance.now(); eventId.current = crypto.randomUUID(); setShown(false); setAnswer(""); if (at) heading.current?.focus(); }, [at]);

  const next = useCallback(() => setAt((n) => n + 1), []);
  const grade = useCallback(async (rating: Rating) => {
    if (!card || saving) return;
    if (card.again) return next();
    setSaving(true);
    setError("");
    try {
      const r = await gradeCard({ eventId: eventId.current, cardId: card.cardId, exercise: card.exercise, rating, response: answer, durationMs: performance.now() - started.current });
      if (!r.ok) return setError(r.error);
      const ok = rating >= 3 ? 1 : 0;
      setTally((t) => card.exercise === "recognition" ? { ...t, understood: t.understood + ok, understoodOf: t.understoodOf + 1 } : { ...t, produced: t.produced + ok, producedOf: t.producedOf + 1 });
      if (rating === 1) setQueue((q) => [...q, { ...card, again: true }]);
      next();
    } catch (e) { unstable_rethrow(e); setError(OFFLINE); } finally { setSaving(false); }
  }, [card, saving, answer, next]);

  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || (e.target as HTMLElement).matches?.("input, textarea")) return;
      if (/^[1-4]$/.test(e.key)) void grade(Number(e.key) as Rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, grade]);

  if (!card) return (
    <div className="stack exercise">
      <h2>Session complete</h2>
      {tally.understoodOf > 0 && <p>You understood {tally.understood} of {tally.understoodOf}.</p>}
      {tally.producedOf > 0 && <p>You produced {tally.produced} of {tally.producedOf} without help.</p>}
      <div className="row"><button className="button" onClick={() => { router.refresh(); router.push("/"); }}>Return to today</button><Link href="/library">Open the lexicon</Link></div>
    </div>
  );

  const lang = LANGUAGES[card.language];
  const verdict = card.exercise === "recall" ? compareAnswer(answer, card.term, card.language) : null;
  const used = card.exercise === "production" ? findTerm(answer, card.term, card.language) !== null : null;
  const suggested: Rating | null = verdict ? SUGGEST[verdict] : used === false ? 1 : null;
  // A definition may quote its own headword; blank it out before retrieval.
  const mask = (t: string) => (t ? cloze(t, card.term, card.language) ?? t : "");

  return (
    <div className="stack exercise">
      <div className="stack tight"><div className="meter"><i style={{ width: `${(100 * at) / queue.length}%` }} /></div>
        <p className="small soft">{at + 1} of {queue.length}. {lang.name}{card.again ? ", second look, not graded" : card.isNew ? ", new" : ""}</p></div>

      {card.exercise === "recognition" ? (
        <><h2 ref={heading} tabIndex={-1} className="target" lang={card.language}>{card.term}</h2>
          {card.example && <p className="context" lang={card.language}>{card.example}</p>}
          {!shown && <div className="stack"><p className="soft">Say what it means, and who would say it, before you look.</p><div><button className="button primary" autoFocus onClick={() => setShown(true)}>Show the meaning</button></div></div>}</>
      ) : (
        <><h2 ref={heading} tabIndex={-1}>{card.exercise === "recall" ? `How do you say this in ${lang.name}?` : `Say this in a ${lang.name} sentence of your own`}</h2>
          {card.exercise === "production"
            ? <><p className="context">{mask(card.cue || card.translation || card.definition)}</p><p className="small soft">Use the expression you have been studying for this, without being told which.</p></>
            : <div className="stack tight"><p className="context">{mask(card.translation) || <span lang={card.language}>{mask(card.definition)}</span>}</p>{card.translation && card.definition && <p className="soft" lang={card.language}>{mask(card.definition)}</p>}{card.cloze && <p className="context" lang={card.language}>{card.cloze}</p>}</div>}
          {!shown ? (
            <form onSubmit={(e) => { e.preventDefault(); setShown(true); (document.activeElement as HTMLElement | null)?.blur(); }}>
              <label className="field"><span>{card.exercise === "recall" ? "The expression, in its dictionary form" : "Your sentence"}</span>
                {card.exercise === "recall"
                  ? <input key={at} autoFocus lang={card.language} value={answer} onChange={(e) => setAnswer(e.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} />
                  : <textarea key={at} autoFocus lang={card.language} value={answer} onChange={(e) => setAnswer(e.target.value)} autoCorrect="off" autoComplete="off" spellCheck={false} />}</label>
              <div className="row"><button className="button primary">{answer.trim() ? "Compare" : "I cannot recall it"}</button></div>
            </form>
          ) : (
            <div className="stack tight" role="status">
              {answer.trim() && <p className="soft">You wrote: <span className="foreign" lang={card.language}>{answer}</span></p>}
              {verdict && <p>{VERDICT[verdict]}</p>}
              {used !== null && <p>{used ? "The expression appears in your sentence. Whether it is used well is yours to judge." : "The expression sought was not found in your sentence."}</p>}
              <p className="target" lang={card.language}>{card.term}</p>
            </div>
          )}</>
      )}

      {shown && <>
        <div className="stack tight">
          {card.translation && <p className="context">{card.translation}</p>}
          {card.definition && <p lang={card.language} className="foreign">{card.definition}</p>}
          {card.exercise !== "recognition" && card.example && <p className="foreign soft" lang={card.language}>{card.example}</p>}
          <p className="small soft">Register: {card.register}.{card.grammar ? ` ${card.grammar}` : ""}</p>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        {card.again ? <div><button className="button primary" autoFocus onClick={next}>Continue</button></div> : (
          <div className="stack tight"><p className="small soft">{card.exercise === "recognition" ? "Did you understand it?" : card.exercise === "recall" ? "How did retrieval go?" : "How did you use it?"}{suggested ? " A suggestion is marked." : ""}</p>
            <div className="grades">{GRADES[card.exercise].map((g, i) => (
              <button key={g} className={`button${suggested === i + 1 ? " primary" : ""}`} disabled={saving} onClick={() => grade((i + 1) as Rating)}>{g}<small aria-hidden>{i + 1}</small></button>))}</div></div>)}
      </>}
    </div>
  );
}
