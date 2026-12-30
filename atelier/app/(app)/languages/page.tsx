import Link from "next/link";
import { PageHead } from "@/components/ui";
import { getSettings } from "@/lib/data/core";
import { stageCounts } from "@/lib/data/lexicon";
import { authedDb } from "@/lib/auth";
import { LANG_ORDER, LANGUAGES, STAGES } from "@/lib/languages";

export const metadata = { title: "Languages" };
export default async function Languages() {
  const db = await authedDb();
  const [settings, stages] = await Promise.all([getSettings(db), stageCounts(db)]);
  const total = LANG_ORDER.reduce((s, l) => s + settings.priorities[l], 0);
  return (
    <div className="stack wide">
      <PageHead title="Languages" />
      <ul className="list">{LANG_ORDER.map((l) => {
        const d = LANGUAGES[l], c = stages[l], n = STAGES.reduce((s, k) => s + c[k], 0);
        return (
          <li key={l} className="stack tight" style={{ paddingBlock: "1.5rem" }}>
            <h2><Link href={`/languages/${l}`}><span lang={l}>{d.endonym}</span></Link> <span className="soft">{d.name}</span></h2>
            <p>{d.objective}</p>
            <p className="small soft">{d.role}, {Math.round((100 * settings.priorities[l]) / total)}% of study time. {n ? `${n} expressions, ${c.production + c.internalization} in active use.` : "No expressions yet."}</p>
          </li>
        );
      })}</ul>
    </div>
  );
}
