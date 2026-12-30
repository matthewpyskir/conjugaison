"use client";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { Result } from "@/lib/actions/shared";

export const OFFLINE = "The server could not be reached. Nothing was lost: try again.";

/** Submit to a server action without clearing the fields when something needs correcting. */
export function ActionForm({ action, children, submit, reset = true, primary = true, className }: {
  action: (form: FormData) => Promise<Result>; children: ReactNode; submit: string; reset?: boolean; primary?: boolean; className?: string;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);
  return (
    <form className={className} onSubmit={(e) => {
      e.preventDefault();
      const form = e.currentTarget, data = new FormData(form);
      start(async () => {
        try {
          const r = await action(data);
          setResult(r);
          if (r?.ok && reset) form.reset();
        } catch (err) { unstable_rethrow(err); setResult({ ok: false, error: OFFLINE }); }
      });
    }}>
      {children}
      <div className="row">
        <button className={`button${primary ? " primary" : ""}`} disabled={pending}>{pending ? "Working…" : submit}</button>
        <span role="status" className={`message${result && !result.ok ? " error" : ""}`}>{!pending && result && (result.ok ? result.message : result.error)}</span>
      </div>
    </form>
  );
}

/** A single action behind a button, with an optional second click to confirm. */
export function ActionButton({ action, children, confirm, className = "link quiet", then }: { action: () => Promise<Result | void>; children: ReactNode; confirm?: string; className?: string; then?: string }) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const router = useRouter();
  const go = () => start(async () => {
    try {
      const r = await action();
      setError(r && !r.ok ? r.error : "");
      setNote(r?.ok ? r.message ?? "" : "");
      if (then && (!r || r.ok)) router.push(then);
      setAsking(false);
    } catch (err) { unstable_rethrow(err); setError(OFFLINE); }
  });
  if (asking) return <span className="row small"><span>{confirm}</span><button type="button" className="link" disabled={pending} onClick={go}>Yes</button><button type="button" className="link quiet" onClick={() => setAsking(false)}>No</button></span>;
  if (note) return <span role="status" className="small soft">{note}</span>;
  return <><button type="button" className={className} disabled={pending} onClick={() => (confirm ? setAsking(true) : go())}>{pending ? "Working…" : children}</button>{error && <span role="alert" className="error small">{error}</span>}</>;
}

export function TimezoneProbe({ save }: { save: (tz: string) => Promise<unknown> }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    save(Intl.DateTimeFormat().resolvedOptions().timeZone).catch(() => {});
  }, [save]);
  return null;
}
