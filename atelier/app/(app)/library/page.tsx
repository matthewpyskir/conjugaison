import Link from "next/link";
import { langFrom, LangTabs, one, PageHead, type Search } from "@/components/ui";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { listItems, reviewQueue } from "@/lib/data/lexicon";
import { LANGUAGES, STAGE_LABEL, STAGES, type Stage } from "@/lib/languages";

export const metadata = { title: "Library" };
const PAGE = 100;
export default async function Library({ searchParams }: { searchParams: Search }) {
  const q = await searchParams, lang = langFrom(q.lang), text = one(q.q)?.slice(0, 100), stage = STAGES.find((s) => s === one(q.stage)) as Stage | undefined;
  const limit = Math.min(5000, Math.max(PAGE, Number(one(q.show)) || PAGE));
  const db = await authedDb();
  const [{ rows, total }, queue] = await Promise.all([listItems(db, { language: lang, stage, q: text, limit }), reviewQueue(db, await getSettings(db))]);
  const filtered = Boolean(lang || stage || text);
  const more = new URLSearchParams(Object.entries({ lang, stage, q: text, show: String(limit + PAGE) }).flatMap(([k, v]) => (v ? [[k, v]] : [])));
  return (
    <div className="stack wide">
      <PageHead title="Library" />
      <div className="row"><Link className="button primary" href="/library/review">Review{queue.total ? ` (${queue.total})` : ""}</Link><Link className="button" href="/library/add">Add expressions</Link><Link href="/library/texts">Reading room</Link></div>
      <section className="stack">
        <div className="section-title"><h2>Lexicon</h2><span className="small soft">{total} {total === 1 ? "expression" : "expressions"}</span></div>
        <LangTabs base="/library" current={lang} all params={{ stage, q: text }} />
        <form role="search" className="row" style={{ maxWidth: "none" }}>
          {lang && <input type="hidden" name="lang" value={lang} />}
          <label style={{ flex: "1 1 12rem" }}><span className="sr">Search</span><input name="q" type="search" defaultValue={text} placeholder="Search expressions and meanings" /></label>
          <label style={{ flex: "0 1 12rem" }}><span className="sr">Stage</span><select name="stage" defaultValue={stage ?? ""}><option value="">Every stage</option>{STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select></label>
          <button className="button">Filter</button>
        </form>
        {rows.length ? <ul className="list">{rows.map((r) => (
          <li key={r.id} className="row between" style={{ alignItems: "baseline" }}>
            <span style={{ flex: "1 1 15rem" }}><Link href={`/library/${r.id}`} className="foreign" lang={r.language}>{r.term}</Link><br /><span className="soft">{r.translation || r.definition}</span></span>
            <span className="small soft">{lang ? "" : `${LANGUAGES[r.language].name}, `}{lang ? STAGE_LABEL[r.stage] : STAGE_LABEL[r.stage].toLowerCase()}</span></li>))}</ul>
          : <p className="soft">{filtered ? "Nothing matches." : <>The lexicon is empty. <Link href="/library/add">Add expressions</Link>, or collect them from a text in the <Link href="/library/texts">reading room</Link>.</>}</p>}
        {total > rows.length && <div><Link className="button" href={`/library?${more}`} scroll={false}>Show more</Link></div>}
      </section>
    </div>
  );
}
