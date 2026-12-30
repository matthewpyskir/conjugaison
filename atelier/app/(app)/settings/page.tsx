import { ActionForm } from "@/components/forms";
import { Field, PageHead, Section } from "@/components/ui";
import { signOut } from "@/lib/actions/session";
import { restoreBackup, saveSettings } from "@/lib/actions/study";
import { aiStatus } from "@/lib/ai";
import { AI_TASKS, modelFor } from "@/lib/ai/config";
import { authedDb } from "@/lib/auth";
import { getSettings } from "@/lib/data/core";
import { ACTIVITIES } from "@/lib/domain/planner";
import { LANG_ORDER, LANGUAGES } from "@/lib/languages";

export const metadata = { title: "Settings" };
export default async function Settings() {
  const db = await authedDb();
  const [s, ai] = await Promise.all([getSettings(db), aiStatus(db)]);
  const zones = Intl.supportedValuesOf("timeZone"), tz = s.timezone ?? "UTC";
  return (
    <div className="stack wide">
      <PageHead title="Settings" />
      <ActionForm action={saveSettings} submit="Save settings" reset={false}>
        <div className="stack wide">
          <Section title="Study">
            <div className="fields">
              <Field label="Usual time each day"><select name="dailyMinutes" defaultValue={s.dailyMinutes}>{[...new Set([15, 30, 60, 90, 120, s.dailyMinutes])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></Field>
              <Field label="New expressions each day" hint="Each brings about ten reviews later on."><input name="newPerDay" type="number" inputMode="numeric" min={0} max={100} defaultValue={s.newPerDay} required /></Field>
              <Field label="Time zone" hint="Decides when a new day begins."><select name="timezone" defaultValue={tz}>{[...new Set([tz, "UTC", ...zones])].map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}</select></Field>
            </div>
          </Section>
          <Section title="Priorities">
            <p className="small soft">Shares of your time. They need not add up to 100; only the proportions count. The planner looks back four weeks and makes up what a language is owed.</p>
            <div className="fields">{LANG_ORDER.map((l) => <Field key={l} label={LANGUAGES[l].name}><input name={`priority_${l}`} type="number" inputMode="numeric" min={0} max={100} step="any" defaultValue={s.priorities[l]} required /></Field>)}</div>
          </Section>
          <Section title="Kinds of exercise">
            <div className="fields">{ACTIVITIES.map((a) => <Field key={a.key} label={a.label}><select name={`pref_${a.key}`} defaultValue={s.preferences[a.key] ?? 1}><option value={2}>More often</option><option value={1}>As needed</option><option value={0}>Never</option></select></Field>)}</div>
          </Section>
        </div>
      </ActionForm>

      <section id="ai" className="stack"><div className="section-title"><h2>Artificial intelligence</h2></div>
        {ai.configured ? <>
          <p>Connected. Estimated spending this month: ${ai.spent.toFixed(2)} of ${ai.budget.toFixed(2)}.{ai.exhausted ? " The cap is reached, so requests are paused until next month." : ""}</p>
          <p className="small soft">{AI_TASKS.map((t) => `${t[0]!.toUpperCase() + t.slice(1)} uses ${modelFor(t)}.`).join(" ")} Your provider’s invoice is authoritative; this figure is computed from token counts.</p></>
          : <><p>Not configured. Everything except the expression laboratory works without it.</p>
            <ol className="stack tight" style={{ listStyle: "decimal", paddingLeft: "1.3rem" }}><li>Create an API key at platform.claude.com and add a small amount of credit.</li><li>Put it in the file <code>.env.local</code>, on the line beginning <code>ANTHROPIC_API_KEY=</code>. On a hosted copy, add it as an environment variable.</li><li>Restart the application.</li></ol>
            <p className="small soft">The key stays on the server. It is never sent to the browser and never included in a backup.</p></>}
      </section>

      <Section title="Backup">
        <p>A single file with everything you have recorded. Download one every month, and before restoring another.</p>
        <div><a className="button" href="/api/export" download>Download a backup</a></div>
        <details><summary>Restore from a backup</summary>
          <ActionForm action={restoreBackup} submit="Replace everything" primary={false}>
            <p className="notice">This replaces all current data with the contents of the file.</p>
            <Field label="Backup file"><input name="file" type="file" accept="application/json,.json" required /></Field>
            <Field label="Type REPLACE to confirm"><input name="confirm" autoComplete="off" required /></Field>
          </ActionForm></details>
      </Section>
      <form action={signOut}><div><button className="link quiet">Sign out</button></div></form>
    </div>
  );
}
