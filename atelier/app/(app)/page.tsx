import Link from "next/link";
import { Programme } from "@/components/programme";
import { minutesText, Section } from "@/components/ui";
import { getSettings, today, upcomingMilestones } from "@/lib/data/core";
import { reviewQueue, reviewSuccess, stageCounts } from "@/lib/data/lexicon";
import { minutesSince, todaysPlan } from "@/lib/data/time";
import { patterns } from "@/lib/data/evidence";
import { authedDb } from "@/lib/auth";
import { addDays, daysBetween, formatDay } from "@/lib/domain/dates";
import { LANG_ORDER, LANGUAGES, STAGES } from "@/lib/languages";

export default async function Today() {
  const db = await authedDb();
  const settings = await getSettings(db);
  const day = today(settings);
  const plan = await todaysPlan(db, settings);
  const [queue, spent, stages, success, milestones, recurring] = await Promise.all([
    reviewQueue(db, settings), minutesSince(db, addDays(day, -6)), stageCounts(db), reviewSuccess(db, new Date(Date.now() - 90 * 86_400_000)), upcomingMilestones(db, day), patterns(db, { limit: 3 }),
  ]);
  const week = Object.fromEntries(LANG_ORDER.map((l) => [l, spent.filter((s) => s.language === l).reduce((n, s) => n + s.minutes, 0)]));
  const all = LANG_ORDER.flatMap((l) => STAGES.map((s) => stages[l][s])).reduce((a, b) => a + b, 0);
  return (
    <div className="stack wide">
      <header className="head"><h1>{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</h1></header>
      <div className="columns">
        <div className="stack wide">
          <Programme key={`${plan.day}-${plan.minutes}`} blocks={plan.blocks} minutes={plan.minutes} />
          <Section title="Languages" aside="time over seven days; share of reviews answered over ninety">
            <div className="scroll"><table>
              <thead><tr><th>Language</th><th className="num">This week</th><th className="num">Understood</th><th className="num">Produced</th></tr></thead>
              <tbody>{LANG_ORDER.map((l) => {
                const s = success[l];
                return <tr key={l}><td><Link href={`/languages/${l}`}>{LANGUAGES[l].name}</Link></td><td className="num">{week[l] ? minutesText(week[l]!) : "–"}</td>
                  <td className="num">{s.understoodOf ? `${Math.round((100 * s.understood) / s.understoodOf)}%` : "–"}</td><td className="num">{s.producedOf ? `${Math.round((100 * s.produced) / s.producedOf)}%` : "–"}</td></tr>;
              })}</tbody>
            </table></div>
          </Section>
        </div>
        <aside className="stack wide">
          <Section title="Review">
            {queue.total ? <><p><span className="figure">{queue.total}</span> ready to review</p><div><Link className="button" href="/library/review">Begin review</Link></div></>
              : all ? <p className="soft">Nothing is due. Come back tomorrow, or <Link href="/library/add">add an expression</Link>.</p>
              : <p className="soft">Your lexicon is empty. <Link href="/library/add">Add your first expressions</Link> to begin.</p>}
          </Section>
          {recurring.length > 0 && <Section title="Recurring"><ul className="stack">{recurring.map((p) => <li key={p.language + p.pattern + p.category}><span className="foreign">{p.pattern}</span><br /><span className="small soft">{LANGUAGES[p.language].name}, noted {p.count === 1 ? "once" : `${p.count} times`}</span></li>)}</ul></Section>}
          <Section title="Ahead">
            {milestones.length ? <ul className="stack">{milestones.slice(0, 4).map((m) => <li key={m.id}>{m.title}<br /><span className="small soft">{LANGUAGES[m.language].name}, {formatDay(m.day)}, {daysBetween(day, m.day) === 0 ? "today" : `in ${daysBetween(day, m.day)} days`}</span></li>)}</ul>
              : <p className="soft">No examination or assessment is planned. Set one on a <Link href="/languages">language page</Link>.</p>}
          </Section>
        </aside>
      </div>
    </div>
  );
}
