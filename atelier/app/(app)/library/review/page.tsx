import Link from "next/link";
import { ReviewSession } from "@/components/review-session";
import { langFrom, PageHead, type Search } from "@/components/ui";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { reviewQueue } from "@/lib/data/lexicon";

export const metadata = { title: "Review" };
export default async function Review({ searchParams }: { searchParams: Search }) {
  const db = await authedDb();
  const { queue } = await reviewQueue(db, { ...(await getSettings(db)), language: langFrom((await searchParams).lang) });
  if (queue.length) return <><h1 className="sr">Review</h1><ReviewSession cards={queue} /></>;
  return <div className="stack wide"><PageHead title="Nothing to review">Everything due has been seen, and today’s new expressions are used up.</PageHead><div className="row"><Link className="button" href="/library/add">Add expressions</Link><Link href="/">Return to today</Link></div></div>;
}
