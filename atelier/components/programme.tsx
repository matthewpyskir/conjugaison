"use client";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { replan, setBlock } from "@/lib/actions/study";
import type { PlanBlock } from "@/lib/domain/planner";
import { LANGUAGES } from "@/lib/languages";
import { OFFLINE } from "./forms";

const LENGTHS = [15, 30, 60, 90, 120];
export function Programme({ blocks, minutes }: { blocks: PlanBlock[]; minutes: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const act = (work: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    try { const r = await work(); setError(r.ok ? "" : r.error ?? ""); } catch (e) { unstable_rethrow(e); setError(OFFLINE); }
  });
  const done = blocks.filter((b) => b.status === "done").reduce((s, b) => s + b.minutes, 0);
  return (
    <section className="stack" aria-busy={pending}>
      <div className="section-title"><h2>Programme</h2><span className="small soft">{done} of {minutes} minutes done</span></div>
      <div className="choices" role="group" aria-label="Time available today, in minutes">
        {LENGTHS.map((m) => <button key={m} type="button" aria-pressed={m === minutes} disabled={pending} onClick={() => act(() => replan(m))}>{m} min</button>)}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {blocks.length === 0 && <p className="soft">Nothing is planned. Check that at least one language has a priority in <Link href="/settings">Settings</Link>.</p>}
      <ol className="programme">{blocks.map((b) => <Block key={b.id} b={b} pending={pending} set={(status, m) => act(() => setBlock({ id: b.id, status, minutes: m }))} />)}</ol>
    </section>
  );
}

function Block({ b, pending, set }: { b: PlanBlock; pending: boolean; set: (s: PlanBlock["status"], minutes?: number) => void }) {
  const [asking, setAsking] = useState(false);
  const [spent, setSpent] = useState(String(b.minutes));
  const closed = b.status !== "open";
  return (
    <li className={closed ? "closed" : undefined}>
      <div className="minutes">{b.minutes}<small>min</small></div>
      <div className="stack tight">
        <h3>{b.language ? `${LANGUAGES[b.language].name}: ${b.label.toLowerCase()}` : b.label}</h3>
        {closed ? (
          <div className="row small soft"><span>{b.status === "done" ? "Done" : "Skipped"}</span><button className="link quiet" disabled={pending} onClick={() => set("open")}>Reopen</button></div>
        ) : (<>
          <p>{b.instruction}</p>
          <p className="small soft">{b.reason}</p>
          {asking ? (
            <form className="row" onSubmit={(e) => { e.preventDefault(); setAsking(false); set("done", Number(spent)); }}>
              <label className="row small">Minutes spent <input style={{ width: "5rem" }} type="number" inputMode="numeric" min={1} max={600} required value={spent} onChange={(e) => setSpent(e.target.value)} /></label>
              <button className="button" disabled={pending}>Record</button>
            </form>
          ) : (
            <div className="row">
              {b.href && <Link href={b.href} className="link">{b.hrefLabel}</Link>}
              <button className="link quiet" disabled={pending} onClick={() => (b.timed ? set("done") : setAsking(true))}>Mark as done</button>
              <button className="link quiet" disabled={pending} onClick={() => set("skipped")}>Skip</button>
            </div>
          )}
        </>)}
      </div>
    </li>
  );
}
