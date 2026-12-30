import Link from "next/link";
import { ActionButton } from "@/components/forms";
import { dateText, langFrom, LangTabs, minutesText, PageHead, Section, type Search } from "@/components/ui";
import { dismissObservation } from "@/lib/actions/practice";
import { authedDb } from "@/lib/auth";
import { getSettings, today } from "@/lib/data/core";
import { listObservations, patterns } from "@/lib/data/evidence";
import { reviewSuccess, stageCounts } from "@/lib/data/lexicon";
import { minutesSince } from "@/lib/data/time";
import { addDays, formatDay, weekStart } from "@/lib/domain/dates";
import { CATEGORY_LABEL, LANG_ORDER, LANGUAGES, langName, STAGE_LABEL, STAGES } from "@/lib/languages";

export const metadata = { title: "Progress" };
const ORIGIN = { self: "your own note", exercise: "an exercise", ai: "an AI model" };
export default async function Progress({ searchParams }: { searchParams: Search }) {
  const lang = langFrom((await searchParams).lang);
  const db = await authedDb();
  const settings = await getSettings(db);
  const day = today(settings), first = addDays(weekStart(day), -77);
  const [time, stages, success, interference, evidence] = await Promise.all([
    minutesSince(db, first), stageCounts(db), reviewSuccess(db, new Date(Date.now() - 90 * 86_400_000)), patterns(db, { interferenceOnly: true, limit: 10 }), listObservations(db, { language: lang, limit: 40 }),
  ]);
  const weeks = Array.from({ length: 12 }, (_, i) => { const w = addDays(first, i * 7); return { w, m: time.filter((t) => weekStart(t.day) === w).reduce((s, t) => s + t.minutes, 0) }; });
  const peak = Math.max(1, ...weeks.map((w) => w.m));
  const recent = time.filter((t) => t.day > addDays(day, -28)), total = recent.reduce((s, t) => s + t.minutes, 0);
  const weight = LANG_ORDER.reduce((s, l) => s + settings.priorities[l], 0);
  const measured = LANG_ORDER.filter((l) => success[l].understoodOf + success[l].producedOf > 0);
  const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);
  return (
    <div className="stack wide">
      <PageHead title="Progress">Evidence, with its sources. Nothing on this page is a certified level.</PageHead>

      <Section title="Understanding and producing" aside="reviews answered, last ninety days">
        {measured.length ? <>
          <div className="legend"><span><i />Understood</span><span><i className="b" />Produced unaided</span></div>
          <div className="bars">{measured.map((l) => { const s = success[l]; return (
            <div key={l} className="stack tight"><h3>{LANGUAGES[l].name}</h3>
              {([["", "Understood", s.understood, s.understoodOf], [" b", "Produced", s.produced, s.producedOf]] as const).map(([c, label, ok, of]) => (
                <div key={label} className="bar"><div className="track" role="img" aria-label={`${label}: ${of ? `${pct(ok, of)}%, ${ok} of ${of}` : "no reviews"}`}><span className={`fill${c}`} style={{ width: `${pct(ok, of)}%` }} /></div><span>{of ? `${pct(ok, of)}% of ${of}` : "no reviews"}</span></div>))}
            </div>); })}</div>
          <p className="small soft">Production is graded by you, after comparison with the expected answer. The distance between the two bars is the work.</p></>
          : <p className="soft">This compares what you understand with what you can say. It fills in after your first <Link href="/library/review">review</Link>.</p>}
      </Section>

      <Section title="Time" aside="twelve weeks">
        {total || weeks.some((w) => w.m) ? <>
          <div className="stack tight"><p className="small soft">Busiest week: {minutesText(peak)}</p>
            <div className="weeks" role="group" aria-label="Minutes studied each week">{weeks.map(({ w, m }) => <div key={w} tabIndex={0} aria-label={`Week of ${formatDay(w)}: ${minutesText(m)}`}><i style={{ height: `${(100 * m) / peak}%` }} /><span className="tip">{formatDay(w, { day: "numeric", month: "short" })}: {minutesText(m)}</span></div>)}</div>
            <div className="row between small soft"><span>{formatDay(first, { day: "numeric", month: "short" })}</span><span>This week</span></div></div>
          <h3>Share by language, last four weeks</h3>
          <div className="legend"><span><i />Actual</span><span><i className="goal" />Your priority</span></div>
          <div className="bars">{LANG_ORDER.map((l) => { const m = recent.filter((t) => t.language === l).reduce((s, t) => s + t.minutes, 0), p = pct(m, total), goal = pct(settings.priorities[l], weight); return (
            <div key={l} className="stack tight"><span className="small">{LANGUAGES[l].name}</span><div className="bar"><div className="track" role="img" aria-label={`${p}% of time, priority ${goal}%`}><span className="fill" style={{ width: `${p}%` }} /><span className="goal" style={{ left: `${goal}%` }} /></div><span>{p}%, {minutesText(m)}</span></div></div>); })}</div></>
          : <p className="soft">No time recorded yet. Reviews, writing and drills are timed for you; other work is recorded from <Link href="/">Today</Link> or <Link href="/immersion">Immersion</Link>.</p>}
      </Section>

      <Section title="Lexicon by stage">
        <div className="scroll"><table style={{ minWidth: "38rem" }}><thead><tr><th>Language</th>{STAGES.map((s) => <th key={s} className="num">{STAGE_LABEL[s]}</th>)}</tr></thead>
          <tbody>{LANG_ORDER.map((l) => <tr key={l}><td><Link href={`/library?lang=${l}`}>{LANGUAGES[l].name}</Link></td>{STAGES.map((s) => <td key={s} className="num">{stages[l][s] || <span className="soft">0</span>}</td>)}</tr>)}</tbody></table></div>
        <details><summary>How a stage is decided</summary><p className="small">Recognition: understood once in review. Recall: retrieved on two different days. Production: used in a sentence of your own on two different days. Internalization: used unprompted in your writing on four different days spread over at least three weeks. Two failures in a row return an expression to recognition. These thresholds are a reasoned choice, not a scientific standard.</p></details>
      </Section>

      <Section title="Archive"><p>Texts written to the same task, months apart, side by side.</p><div><Link className="button" href="/progress/archive">Open the archive</Link></div></Section>

      <Section title="Interference between languages">
        {interference.length ? <div className="scroll"><table><thead><tr><th>Pattern</th><th>Into</th><th>From</th><th className="num">Times</th></tr></thead><tbody>{interference.map((p) => <tr key={p.language + p.pattern + p.interferenceFrom + p.category}><td>{p.pattern}</td><td>{LANGUAGES[p.language].name}</td><td>{langName(p.interferenceFrom!)}</td><td className="num">{p.count}</td></tr>)}</tbody></table></div>
          : <p className="soft">None recorded yet. The <Link href="/laboratory/contrast">contrastive drills</Link> look for it.</p>}
      </Section>

      <section id="evidence" className="stack"><div className="section-title"><h2>Evidence</h2><span className="small soft">difficulties, most recent first</span></div>
        <LangTabs base="/progress" current={lang} all />
        {evidence.length ? <ul className="list">{evidence.map((o) => (
          <li key={o.id} className="stack tight"><p><span className="foreign">{o.pattern}</span></p>
            {o.excerpt && <p className="soft" lang={o.language}>{o.excerpt}{o.correction ? ` → ${o.correction}` : ""}</p>}
            <div className="row small soft"><span>{LANGUAGES[o.language].name}, {CATEGORY_LABEL[o.category].toLowerCase()}. From {ORIGIN[o.origin]}, {dateText(o.createdAt, settings.timezone)}.</span><ActionButton action={dismissObservation.bind(null, o.id)}>Dismiss as mistaken</ActionButton></div></li>))}</ul> : <p className="soft">No difficulties recorded.</p>}
      </section>
    </div>
  );
}
