"use client";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ContrastItem } from "@/content/contrast";
import { submitDrill } from "@/lib/actions/practice";
import { langName } from "@/lib/languages";
import { OFFLINE } from "./forms";

type Item = ContrastItem & { shuffled: string[] };
export function Drill({ items: initial }: { items: Item[] }) {
  const [items] = useState(initial); // a refresh must not reshuffle a round in progress
  const [at, setAt] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [missed, setMissed] = useState<Item[]>([]);
  const started = useRef(0), eventId = useRef("");
  const router = useRouter();
  useEffect(() => { started.current = performance.now(); eventId.current = crypto.randomUUID(); }, [at]);
  const item = items[at];

  if (!item) return (
    <div className="stack exercise"><h2>{items.length - missed.length} of {items.length} right</h2>
      {missed.length > 0 && <><p>To watch for:</p><ul className="list">{missed.map((m) => <li key={m.id}><span className="foreign">{m.pattern}</span><br /><span className="small soft">{m.why}</span></li>)}</ul></>}
      <div className="row"><button className="button" onClick={() => location.reload()}>Another round</button><Link href="/laboratory">Laboratory</Link></div></div>
  );
  const save = async (answer: string) => {
    setSaving(true); setError("");
    try {
      const r = await submitDrill({ eventId: eventId.current, itemId: item.id, answer, durationMs: performance.now() - started.current });
      if (!r.ok) setError(r.error);
    } catch (e) { unstable_rethrow(e); setError(OFFLINE); } finally { setSaving(false); }
  };
  const choose = (o: string) => { setChoice(o); if (o !== item.options[0]) setMissed((m) => [...m, item]); void save(o); };
  const [before, after] = item.sentence.split("___");
  return (
    <div className="stack exercise">
      <div className="stack tight"><div className="meter"><i style={{ width: `${(100 * at) / items.length}%` }} /></div><p className="small soft">{at + 1} of {items.length}</p></div>
      <div className="stack tight"><p>{item.task}</p>
        <p className="target" lang={item.language}>{after === undefined ? before : <>{before}<span style={{ borderBottom: "2px solid", paddingInline: ".2em" }}>{choice ? (item.options[0] === "(nothing)" ? "∅" : item.options[0]) : "\u2003\u2003"}</span>{after}</>}</p></div>
      <div className="options" role="group" aria-label="Choices">{item.shuffled.map((o) => (
        <button key={o} className={`button${choice && o === item.options[0] ? " right" : choice === o ? " wrong" : ""}`} disabled={choice !== null} onClick={() => choose(o)}>{o}</button>))}</div>
      {choice && <div className="stack" role="status">
        <div className="stack tight"><h3>{choice === item.options[0] ? "Right" : "Not here"}: {item.pattern}</h3><p>{item.why}</p><p className="small soft">Typical interference from {langName(item.from)}.</p></div>
        {error ? <div className="row"><span className="error" role="alert">{error}</span><button className="button" disabled={saving} onClick={() => save(choice)}>Save again</button></div>
          : <div><button className="button primary" disabled={saving} autoFocus onClick={() => { setChoice(null); setAt(at + 1); if (at + 1 === items.length) router.refresh(); }}>{saving ? "Saving…" : "Continue"}</button></div>}
      </div>}
    </div>
  );
}
