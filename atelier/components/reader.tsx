"use client";
import { useEffect, useRef, useState } from "react";
import { saveNewItem } from "@/lib/actions/lexicon";
import { sentenceAround, type Segment } from "@/lib/domain/text";
import type { Lang } from "@/lib/languages";
import { ActionForm } from "./forms";
import { KIND_LABEL, KINDS } from "@/lib/languages";

type Known = { id: string; term: string; translation: string; definition: string };
export function Reader({ language, title, paragraphs }: { language: Lang; title: string; paragraphs: Segment<Known>[][] }) {
  const root = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<{ term: string; context: string } | null>(null);
  const [capture, setCapture] = useState<{ term: string; context: string } | null>(null);
  const [gloss, setGloss] = useState<Known | null>(null);
  useEffect(() => {
    const onSelect = () => {
      const s = document.getSelection(), text = s?.toString().replace(/\s+/g, " ").trim() ?? "";
      const node = s?.anchorNode?.parentElement?.closest("p[data-paragraph]"), end = s?.focusNode?.parentElement?.closest("p[data-paragraph]");
      setSelected(text && /\p{L}/u.test(text) && text.length <= 200 && node && node === end && root.current?.contains(node) ? { term: text, context: sentenceAround(node.textContent ?? "", text) } : null);
    };
    document.addEventListener("selectionchange", onSelect);
    return () => document.removeEventListener("selectionchange", onSelect);
  }, []);
  const show = capture ?? selected;
  return (
    <>
      <div ref={root} className="prose" lang={language}>{paragraphs.map((p, i) => (
        <p key={i} data-paragraph>{p.map((s, j) => s.item ? <mark key={j} tabIndex={0} role="button" onClick={() => { if (document.getSelection()?.isCollapsed) setGloss(s.item!); }} onKeyDown={(e) => { if (e.key === "Enter") setGloss(s.item!); }}>{s.text}</mark> : <span key={j}>{s.text}</span>)}</p>))}</div>
      {show ? (
        <div className="capture stack" role="region" aria-label="Capture an expression">
          {capture ? (<>
            <div className="row between"><h3>New expression</h3><button className="link quiet" onClick={() => setCapture(null)}>Close</button></div>
            <ActionForm key={capture.term + capture.context} submit="Add to lexicon" reset={false} action={async (form) => {
              const r = await saveNewItem(form);
              if (r.ok) setTimeout(() => setCapture(null), 1200);
              return r;
            }}>
              <input type="hidden" name="language" value={language} /><input type="hidden" name="source" value="reader" /><input type="hidden" name="contextText" value={capture.context} /><input type="hidden" name="contextSource" value={title} />
              <label className="field"><span>Expression</span><input name="term" lang={language} defaultValue={capture.term} required maxLength={300} /></label>
              <label className="field"><span>Meaning</span><input name="translation" required maxLength={500} autoFocus /></label>
              <label className="field"><span>Kind</span><select name="kind" defaultValue={capture.term.includes(" ") ? "collocation" : "word"}>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></label>
              <p className="small soft" lang={language}>{capture.context}</p>
            </ActionForm></>
          ) : <button className="button primary" onPointerDown={(e) => e.preventDefault()} onClick={() => { setCapture(selected); setGloss(null); }}>Add “{show.term.length > 40 ? `${show.term.slice(0, 40)}…` : show.term}”</button>}
        </div>
      ) : gloss && (
        <div className="capture stack tight" role="status"><div className="row between"><h3 lang={language}>{gloss.term}</h3><button className="link quiet" onClick={() => setGloss(null)}>Close</button></div>
          {gloss.translation && <p>{gloss.translation}</p>}{gloss.definition && <p className="soft" lang={language}>{gloss.definition}</p>}</div>
      )}
    </>
  );
}
