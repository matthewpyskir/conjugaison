import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton, ActionForm } from "@/components/forms";
import { dateText, Field, minutesText, PageHead, Section } from "@/components/ui";
import { addAssessment, addMilestone, deleteMilestone } from "@/lib/actions/study";
import { authedDb } from "@/lib/auth";
import { getSettings, today, upcomingMilestones } from "@/lib/data/core";
import { latestAssessments, patterns } from "@/lib/data/evidence";
import { skillEvidence } from "@/lib/data/skills";
import { stageCounts } from "@/lib/data/lexicon";
import { recentActivities } from "@/lib/data/time";
import { formatDay } from "@/lib/domain/dates";
import { activity } from "@/lib/domain/planner";
import { CATEGORY_LABEL, isLang, LANGUAGES, langName, SKILL_LABEL, SKILLS, STAGE_LABEL, STAGES } from "@/lib/languages";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return { title: isLang(code) ? LANGUAGES[code].name : "Not found" };
}
export default async function Language({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isLang(code)) notFound();
  const db = await authedDb();
  const settings = await getSettings(db);
  const day = today(settings), def = LANGUAGES[code];
  const [levels, evidence, found, stages, acts, milestones] = await Promise.all([
    latestAssessments(db, code), skillEvidence(db, code), patterns(db, { language: code, limit: 8 }), stageCounts(db), recentActivities(db, { language: code, limit: 8 }), upcomingMilestones(db, day),
  ]);
  const mine = milestones.filter((m) => m.language === code);
  const level = (skill: string, basis: string) => { const a = levels.find((x) => x.skill === skill && x.basis === basis); return a ? <span title={a.note || undefined}>{a.level}<br /><span className="small soft">{dateText(a.createdAt, settings.timezone)}</span></span> : <span className="soft">–</span>; };
  return (
    <div className="stack wide">
      <PageHead title={def.endonym} lang={code}>{def.objective}</PageHead>
      <p className="small soft">Model for production: {def.model}.</p>

      <Section title="Proficiency by skill">
        <p className="small soft">The first two columns are opinions: yours, or an examiner’s. The third is what this application has actually recorded. It is evidence, not a certified level.</p>
        <div><table className="skills">
          <thead><tr><th>Skill</th><th>Self-assessed</th><th>External result</th><th>Recorded evidence</th></tr></thead>
          <tbody>{SKILLS.map((s) => <tr key={s}><td>{SKILL_LABEL[s]}</td><td data-label="Self-assessed">{level(s, "self")}</td><td data-label="External result">{level(s, "external")}</td><td data-label="Recorded evidence" className={evidence[s] ? "" : "soft"}>{evidence[s] ?? "None yet"}</td></tr>)}</tbody>
        </table></div>
        <details><summary>Record a new assessment</summary>
          <ActionForm action={addAssessment} submit="Record">
            <input type="hidden" name="language" value={code} />
            <div className="fields">
              <Field label="Skill"><select name="skill">{SKILLS.map((s) => <option key={s} value={s}>{SKILL_LABEL[s]}</option>)}</select></Field>
              <Field label="Basis"><select name="basis"><option value="self">My own judgement</option><option value="external">Examination or examiner</option></select></Field>
              <Field label="Level"><input name="level" required maxLength={60} placeholder="B2, ACTFL Advanced High…" /></Field>
              <Field label="Note"><input name="note" maxLength={500} /></Field>
            </div>
          </ActionForm></details>
      </Section>

      <div className="columns halves">
        <Section title="Difficulties" aside={<Link href={`/progress?lang=${code}#evidence`}>Evidence</Link>}>
          {found.length ? <ul className="list">{found.map((p) => <li key={p.pattern + p.category + p.interferenceFrom}><span className="foreign">{p.pattern}</span><br /><span className="small soft">{CATEGORY_LABEL[p.category]}{p.interferenceFrom ? ` from ${langName(p.interferenceFrom)}` : ""}, {p.count === 1 ? "once" : `${p.count} times`}</span></li>)}</ul>
            : <p className="soft">Nothing on record. Difficulties appear here from <Link href={`/laboratory/contrast?lang=${code}`}>drills</Link> and <Link href="/conversation">notes on real conversations</Link>.</p>}
        </Section>
        <Section title="Lexicon" aside={<Link href={`/library?lang=${code}`}>Open</Link>}>
          <table><tbody>{STAGES.map((s) => <tr key={s}><td>{STAGE_LABEL[s]}</td><td className="num">{stages[code][s]}</td></tr>)}</tbody></table>
        </Section>
      </div>
      <div className="columns halves">
        <Section title="Recent work">
          {acts.length ? <ul className="list">{acts.map((a) => <li key={a.id}>{a.title || activity(a.type)?.label || "Review"}<br /><span className="small soft">{formatDay(a.day, { day: "numeric", month: "short" })}, {a.minutes < 1 ? "under a minute" : minutesText(a.minutes)}</span></li>)}</ul> : <p className="soft">No study recorded yet.</p>}
        </Section>
        <Section title="Assessments ahead">
          {mine.map((m) => <div key={m.id} className="row between"><span>{m.title}, {formatDay(m.day)}</span><ActionButton action={deleteMilestone.bind(null, m.id)} confirm="Remove it?">Remove</ActionButton></div>)}
          <ActionForm action={addMilestone} submit="Add" primary={false}>
            <input type="hidden" name="language" value={code} />
            <div className="fields"><Field label="Title"><input name="title" required maxLength={200} placeholder={code === "fr" ? "DELF B2" : "Examination or self-test"} /></Field><Field label="Date"><input name="day" type="date" required min={day} /></Field></div>
          </ActionForm>
        </Section>
      </div>
    </div>
  );
}
