import Link from "next/link";
import { langFrom, LangTabs, one, PageHead, dateText, type Search } from "@/components/ui";
import { task } from "@/content/prompts";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { listSamples } from "@/lib/data/samples";

export const metadata = { title: "Archive" };
export default async function Archive({ searchParams }: { searchParams: Search }) {
  const q = await searchParams, lang = langFrom(q.lang) ?? "es";
  const db = await authedDb();
  const [settings, all] = await Promise.all([getSettings(db), listSamples(db, lang)]);
  const keys = [...new Set(all.map((s) => s.taskKey))], key = keys.find((k) => k === one(q.task)) ?? keys[0];
  const set = all.filter((s) => s.taskKey === key).reverse(); // oldest first
  const pick = (v: string | undefined, fallback: number) => set.find((s) => s.id === v) ?? set[fallback];
  const a = pick(one(q.a), 0), b = set.length > 1 ? pick(one(q.b), set.length - 1) : undefined;
  return (
    <div className="stack wide">
      <PageHead title="Archive">Your own words, kept so that you can meet yourself later.</PageHead>
      <LangTabs base="/progress/archive" current={lang} />
      {!a ? <p className="soft">No texts in this language yet. <Link href={`/laboratory/writing?lang=${lang}`}>Write the first one</Link>: the earlier the baseline, the longer the comparison.</p> : <>
        <nav className="choices" aria-label="Task">{keys.map((k) => <Link key={k} href={`/progress/archive?lang=${lang}&task=${k}`} aria-current={k === key ? "true" : undefined}>{task(k)?.title ?? k}</Link>)}</nav>
        <p>{a.prompt}</p>
        {set.length > 2 && <form style={{ maxWidth: "none" }}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="task" value={key} /><div className="row">{(["a", "b"] as const).map((n) => <label key={n} className="field"><span>{n === "a" ? "Earlier" : "Later"}</span><select name={n} defaultValue={(n === "a" ? a : b)!.id}>{set.map((s) => <option key={s.id} value={s.id}>{dateText(s.createdAt, settings.timezone)}</option>)}</select></label>)}<button className="button" style={{ alignSelf: "end" }}>Compare</button></div></form>}
        <div className={b ? "columns halves" : ""}>{[a, b].map((s) => s && (
          <article key={s.id} className="stack"><h2>{dateText(s.createdAt, settings.timezone)}</h2>
            <table><tbody><tr><td>Words</td><td className="num">{s.metrics.words}</td></tr><tr><td>Words a minute</td><td className="num">{s.metrics.wordsPerMinute ?? "–"}</td></tr><tr><td>Words in a sentence</td><td className="num">{s.metrics.wordsPerSentence}</td></tr><tr><td>Lexical diversity</td><td className="num">{s.metrics.lexicalDiversity?.toFixed(2) ?? "–"}</td></tr></tbody></table>
            <div className="prose pre" lang={lang}>{s.body}</div></article>))}</div>
        {!b && <p className="soft">There is nothing to compare it with yet. Benchmarks return after about three months.</p>}
        <p className="small soft">Lexical diversity is the average share of different word forms in fifty consecutive words. Compare it only within one language: Ukrainian and Polish inflect more than French, so their figures run higher.</p></>}
    </div>
  );
}
