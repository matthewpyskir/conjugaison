import { Drill } from "@/components/drill";
import { langFrom, LangTabs, PageHead, type Search } from "@/components/ui";
import { CONTRAST } from "@/content/contrast";
import { authedDb } from "@/lib/auth";
import { drillRecord } from "@/lib/data/evidence";

export const metadata = { title: "Contrastive drills" };
const ROUND = 8;
export default async function Contrast({ searchParams }: { searchParams: Search }) {
  const lang = langFrom((await searchParams).lang) ?? "es";
  const record = new Map((await drillRecord(await authedDb(), lang)).map((r) => [r.pattern, r]));
  // Never seen first, then often missed, then long unseen.
  const rank = (p: string) => { const r = record.get(p); return r ? 100 * (1 - r.misses / r.attempts) - Math.min(90, (Date.now() - r.last!.getTime()) / 86_400_000) : -1000; };
  const items = CONTRAST.filter((c) => c.language === lang).sort((a, b) => rank(a.pattern) - rank(b.pattern)).slice(0, ROUND)
    .map((c) => ({ ...c, shuffled: c.options.filter((o): o is string => Boolean(o)).map((o) => ({ o, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.o) }));
  return (
    <div className="stack wide">
      <PageHead title="Contrastive drills">Where one language quietly answers for another.</PageHead>
      <LangTabs base="/laboratory/contrast" current={lang} />
      <Drill key={lang} items={items} />
      <p className="small soft">These items were drafted by an AI model and have not been checked by native speakers. If one seems wrong, trust your informant over the drill.</p>
    </div>
  );
}
