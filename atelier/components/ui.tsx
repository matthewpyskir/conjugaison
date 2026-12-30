import Link from "next/link";
import type { ReactNode } from "react";
import { KIND_LABEL, KINDS, LANG_ORDER, LANGUAGES, REGISTERS, isLang, type Lang } from "@/lib/languages";

export type Search = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
export const langFrom = (v: string | string[] | undefined): Lang | undefined => { const x = one(v); return isLang(x) ? x : undefined; };

export function PageHead({ title, children, lang }: { title: string; children?: ReactNode; lang?: string }) {
  return <header className="head"><h1 lang={lang}>{title}</h1>{children && <p className="lede">{children}</p>}</header>;
}
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <section className="stack"><div className="section-title"><h2>{title}</h2>{aside && <span className="small soft">{aside}</span>}</div>{children}</section>;
}
export function LangTabs({ base, current, all, params = {} }: { base: string; current?: Lang; all?: boolean; params?: Record<string, string | undefined> }) {
  const href = (l?: Lang) => {
    const q = new URLSearchParams(Object.entries({ ...params, lang: l }).flatMap(([k, v]) => (v ? [[k, v]] : [])));
    return q.size ? `${base}?${q}` : base;
  };
  return (
    <nav className="choices" aria-label="Language">
      {all && <Link href={href()} aria-current={current ? undefined : "true"}>All</Link>}
      {LANG_ORDER.map((l) => <Link key={l} href={href(l)} aria-current={current === l ? "true" : undefined}>{LANGUAGES[l].name}</Link>)}
    </nav>
  );
}
export function Field({ label, hint, children, full }: { label: string; hint?: string; children: ReactNode; full?: boolean }) {
  return <label className={`field${full ? " full" : ""}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function LangSelect({ value, name = "language" }: { value?: Lang; name?: string }) {
  return <select name={name} defaultValue={value ?? "es"}>{LANG_ORDER.map((l) => <option key={l} value={l}>{LANGUAGES[l].name}</option>)}</select>;
}
export function KindSelect({ value = "word" }: { value?: string }) {
  return <select name="kind" defaultValue={value}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select>;
}
export function RegisterSelect({ value = "neutral" }: { value?: string }) {
  return <select name="register" defaultValue={value}>{REGISTERS.map((r) => <option key={r} value={r}>{r[0]!.toUpperCase() + r.slice(1)}</option>)}</select>;
}
/** Marks what is not built yet, so that nothing on screen pretends to work. */
export function Later({ phase, title, children }: { phase: 2 | 3; title: string; children: ReactNode }) {
  return <div className="stack tight"><h3 className="soft">{title}</h3><p className="small soft">Not built yet, planned for phase {phase}. {children}</p></div>;
}
export const minutesText = (m: number) => { const r = Math.round(m); return r < 60 ? `${r} min` : `${Math.floor(r / 60)} h${r % 60 ? ` ${r % 60} min` : ""}`; };
export const dateText = (d: Date, tz: string | null) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: tz ?? "UTC" }).format(d);
export const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : undefined);
