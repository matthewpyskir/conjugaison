"use client";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WritingTask } from "@/content/prompts";
import { confirmUse, saveSample } from "@/lib/actions/practice";
import type { TextMetrics } from "@/lib/domain/metrics";
import { tokenise } from "@/lib/domain/text";
import type { Lang } from "@/lib/languages";
import { OFFLINE } from "./forms";

type Saved = { sampleId: string; metrics: TextMetrics; used: { id: string; term: string }[] };
const IDLE_MS = 60_000;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function WritingDesk({ language, task, tasks, earlier }: { language: Lang; task: WritingTask; tasks: Pick<WritingTask, "key" | "title" | "benchmark">[]; earlier: number }) {
  const [body, setBody] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const last = useRef(0), id = useRef("");
  const router = useRouter();
  const key = `atelier-draft-${language}-${task.key}`;

  useEffect(() => {
    id.current = crypto.randomUUID();
    try { const d = JSON.parse(localStorage.getItem(key) ?? "null"); if (d?.body) { setBody(d.body); setSeconds(d.seconds ?? 0); id.current = d.id ?? id.current; } } catch { /* an unreadable draft is ignored */ }
  }, [key]);
  // The clock runs while you write and stops after a minute without a keystroke.
  useEffect(() => {
    if (saved) return;
    const t = setInterval(() => { if (last.current && Date.now() - last.current < IDLE_MS) setSeconds((s) => s + 1); }, 1000);
    return () => clearInterval(t);
  }, [saved]);
  useEffect(() => { if (body && !saved) try { localStorage.setItem(key, JSON.stringify({ id: id.current, body, seconds })); } catch { /* storage may be full or disabled */ } }, [body, seconds, saved, key]);
  const words = useMemo(() => tokenise(body, language).length, [body, language]);

  const submit = async () => {
    setSaving(true); setError("");
    try {
      const r = await saveSample({ id: id.current, language, taskKey: task.key, body, durationSec: seconds });
      if (!r.ok) return setError(r.error);
      localStorage.removeItem(key);
      setSaved(r);
    } catch (e) { unstable_rethrow(e); setError(OFFLINE); } finally { setSaving(false); }
  };

  if (saved) return (
    <div className="stack wide exercise">
      <div className="stack"><h2>Filed in your archive</h2>
        <table><tbody>
          <tr><td>Words</td><td className="num">{saved.metrics.words}</td></tr>
          <tr><td>Words a minute</td><td className="num">{saved.metrics.wordsPerMinute ?? "too short to measure"}</td></tr>
          <tr><td>Words in a sentence, on average</td><td className="num">{saved.metrics.wordsPerSentence}</td></tr>
          <tr><td>Lexical diversity</td><td className="num">{saved.metrics.lexicalDiversity?.toFixed(2) ?? "needs 50 words"}</td></tr>
        </tbody></table>
        <p className="small soft">Counts, not grades. They mean something only beside another text written to the same task in the same language.</p></div>
      {saved.used.length > 0 && !confirmed && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          const itemIds = new FormData(e.currentTarget).getAll("used").map(String);
          setSaving(true); setError("");
          try { const r = await confirmUse({ sampleId: saved.sampleId, itemIds }); if (r.ok) setConfirmed(true); else setError(r.error); } catch (err) { unstable_rethrow(err); setError(OFFLINE); } finally { setSaving(false); }
        }}>
          <div className="stack tight"><h3>Did you use these expressions?</h3><p className="small soft">They seem to appear in your text. Confirm the ones used correctly: unprompted use is the strongest evidence there is.</p></div>
          <div>{saved.used.map((u) => <label key={u.id} className="check"><input type="checkbox" name="used" value={u.id} /><span className="foreign" lang={language}>{u.term}</span></label>)}</div>
          <div className="row"><button className="button primary" disabled={saving}>Confirm</button>{error && <span role="alert" className="error">{error}</span>}</div>
        </form>)}
      {confirmed && <p role="status">Recorded in your lexicon.</p>}
      <div className="row"><Link className="button" href={`/progress/archive?lang=${language}&task=${task.key}`}>{earlier ? "Compare with earlier attempts" : "Open the archive"}</Link><Link href="/">Return to today</Link></div>
    </div>
  );
  return (
    <div className="stack desk" style={{ maxWidth: "46rem" }}>
      <label className="field" style={{ maxWidth: "20rem" }}><span>Task</span>
        <select value={task.key} onChange={(e) => router.push(`/laboratory/writing?lang=${language}&task=${e.target.value}`)}>
          <optgroup label="Benchmarks, repeated every three months">{tasks.filter((t) => t.benchmark).map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}</optgroup>
          <optgroup label="Other tasks">{tasks.filter((t) => !t.benchmark).map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}</optgroup>
        </select></label>
      <p className="context">{task.prompt}</p>
      {earlier > 0 && <p className="small soft">You have written to this task before. Do not look at the earlier text until you have finished.</p>}
      <label><span className="sr">Your text</span>
        <textarea lang={language} value={body} maxLength={40000} spellCheck={false} autoCorrect="off" autoComplete="off" onChange={(e) => { last.current = Date.now(); setBody(e.target.value); }} /></label>
      <div className="row between"><span className="soft small">{words} words, {clock(seconds)} of about {task.minutes} minutes. Draft kept on this device.</span>
        <button className="button primary" disabled={saving || words === 0} onClick={submit}>{saving ? "Saving…" : "Finish"}</button></div>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
