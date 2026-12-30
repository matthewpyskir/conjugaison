import { ActionButton, ActionForm } from "@/components/forms";
import { Field, langFrom, LangSelect, Later, minutesText, PageHead, safeUrl, Section, type Search } from "@/components/ui";
import { deleteActivity, logImmersion } from "@/lib/actions/study";
import { authedDb } from "@/lib/auth";
import { getSettings, today } from "@/lib/data/core";
import { recentActivities } from "@/lib/data/time";
import { formatDay } from "@/lib/domain/dates";
import { LANGUAGES, SKILL_LABEL } from "@/lib/languages";

export const metadata = { title: "Immersion" };
export default async function Immersion({ searchParams }: { searchParams: Search }) {
  const lang = langFrom((await searchParams).lang);
  const db = await authedDb();
  const settings = await getSettings(db);
  const day = today(settings);
  const entries = (await recentActivities(db, { limit: 80 })).filter((a) => a.origin === "self").slice(0, 25);
  return (
    <div className="stack wide">
      <PageHead title="Immersion">What you heard, read and discussed outside this application, and how much of it you followed.</PageHead>
      <Section title="Record a session">
        <ActionForm key={lang} action={logImmersion} submit="Record">
          <div className="fields">
            <Field label="Language"><LangSelect value={lang} /></Field>
            <Field label="Activity"><select name="skill"><option value="listening">Listening</option><option value="reading">Reading</option><option value="speaking">Speaking with someone</option></select></Field>
            <Field label="What it was" full><input name="title" required maxLength={300} placeholder="Programme, book, article or subject" /></Field>
            <Field label="Minutes"><input name="minutes" type="number" inputMode="numeric" min={1} max={600} required /></Field>
            <Field label="Date"><input name="day" type="date" defaultValue={day} max={day} required /></Field>
            <Field label="Share you followed, in per cent" hint="Your own estimate. Leave empty if unsure."><input name="comprehension" type="number" inputMode="numeric" min={0} max={100} step={5} /></Field>
            <Field label="Link"><input name="url" type="url" maxLength={2000} placeholder="https://" /></Field>
            <Field label="Worth remembering" full><textarea name="notes" maxLength={2000} rows={2} /></Field>
          </div>
        </ActionForm>
      </Section>
      <Section title="Log">
        {entries.length ? <ul className="list">{entries.map((a) => { const url = safeUrl(a.url); return (
          <li key={a.id} className="stack tight">
            <p>{url ? <a href={url} target="_blank" rel="noreferrer">{a.title}</a> : a.title}</p>
            {a.notes && <p className="soft pre">{a.notes}</p>}
            <div className="row small soft"><span>{LANGUAGES[a.language].name}, {SKILL_LABEL[a.skill].toLowerCase()}, {minutesText(a.minutes)}, {formatDay(a.day)}{a.comprehension !== null ? `, followed about ${a.comprehension}%` : ""}</span>
              {!a.planBlockId && <ActionButton action={deleteActivity.bind(null, a.id)} confirm="Delete this entry?">Delete</ActionButton>}</div>
          </li>); })}</ul> : <p className="soft">Nothing recorded yet.</p>}
      </Section>
      <Section title="Later">
        <div className="columns halves" style={{ gap: "1.4rem 3rem" }}>
          <Later phase={3} title="Scenarios">Meetings, seminars, dinner parties and negotiations with objectives and surprises.</Later>
          <Later phase={3} title="Debate">Defend a position against an opponent who has read more than you.</Later>
          <Later phase={3} title="Newspaper">A daily edition with real, dated and linked sources.</Later>
          <Later phase={3} title="Voice and shadowing">Recording, playback at chosen speed, and comparison over the years.</Later>
        </div>
      </Section>
    </div>
  );
}
