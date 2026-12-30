import Link from "next/link";
import { PageHead } from "@/components/ui";
import { aiStatus } from "@/lib/ai";
import { authedDb } from "@/lib/auth";

export const metadata = { title: "Laboratory" };
export default async function Laboratory() {
  const ai = await aiStatus(await authedDb());
  const rooms = [
    ["/laboratory/writing", "Writing desk", "Timed writing without help. Each text is kept, measured and set beside later attempts at the same task."],
    ["/laboratory/contrast", "Contrastive drills", "False friends, borrowed syntax and case government: the places where your languages leak into one another."],
    ["/laboratory/expression", "Expression laboratory", `Submit a sentence and learn what kind of person it makes you sound like.${ai.configured ? "" : " Needs an AI key, which is not configured yet."}`],
  ] as const;
  return (
    <div className="stack wide">
      <PageHead title="Laboratory">Deliberate practice, one difficulty at a time.</PageHead>
      <ul className="list">{rooms.map(([h, t, d]) => <li key={h} className="stack tight" style={{ paddingBlock: "1.4rem" }}><h2><Link href={h}>{t}</Link></h2><p>{d}</p></li>)}</ul>
    </div>
  );
}
