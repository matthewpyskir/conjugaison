import { WritingDesk } from "@/components/writing-desk";
import { langFrom, LangTabs, one, PageHead, type Search } from "@/components/ui";
import { task, TASKS } from "@/content/prompts";
import { authedDb } from "@/lib/auth";
import { listSamples, nextTask } from "@/lib/data/samples";

export const metadata = { title: "Writing desk" };
export default async function Writing({ searchParams }: { searchParams: Search }) {
  const q = await searchParams, lang = langFrom(q.lang) ?? "es";
  const db = await authedDb();
  const chosen = task(one(q.task) ?? "") ?? (await nextTask(db, lang));
  const earlier = (await listSamples(db, lang)).filter((s) => s.taskKey === chosen.key).length;
  return (
    <div className="stack wide">
      <PageHead title="Writing desk">No dictionary, no translator. Write around what you do not know: that is the skill.</PageHead>
      <LangTabs base="/laboratory/writing" current={lang} params={{ task: one(q.task) }} />
      <WritingDesk key={`${lang}-${chosen.key}`} language={lang} task={chosen} earlier={earlier} tasks={TASKS.map(({ key, title, benchmark }) => ({ key, title, benchmark }))} />
    </div>
  );
}
