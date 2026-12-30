"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const SECTIONS = [["/", "Today"], ["/languages", "Languages"], ["/conversation", "Conversation"], ["/immersion", "Immersion"], ["/laboratory", "Laboratory"], ["/library", "Library"], ["/progress", "Progress"]] as const;
const BOTTOM = ["/", "/laboratory", "/library", "/progress"];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const current = (href: string) => ((href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)) ? ("page" as const) : undefined);
  const rest = SECTIONS.filter(([h]) => !BOTTOM.includes(h));
  return (
    <>
      <header className="masthead"><Link href="/" className="wordmark">Polyglot Atelier</Link><Link href="/settings">Settings</Link></header>
      <aside className="side">
        <nav aria-label="Main"><Link href="/" className="wordmark">Polyglot<br />Atelier</Link>
          <ul>{SECTIONS.map(([h, l]) => <li key={h}><Link href={h} aria-current={current(h)}>{l}</Link></li>)}</ul></nav>
        <Link href="/settings" aria-current={current("/settings")}>Settings</Link>
      </aside>
      {open && <nav className="sheet" aria-label="More sections"><ul>{rest.map(([h, l]) => <li key={h}><Link href={h} aria-current={current(h)} onClick={() => setOpen(false)}>{l}</Link></li>)}</ul></nav>}
      <nav className="tabs-bottom" aria-label="Main">
        {SECTIONS.filter(([h]) => BOTTOM.includes(h)).map(([h, l]) => <Link key={h} href={h} aria-current={current(h)}>{l}</Link>)}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} aria-current={rest.some(([h]) => current(h)) ? "true" : undefined}>More</button>
      </nav>
    </>
  );
}
