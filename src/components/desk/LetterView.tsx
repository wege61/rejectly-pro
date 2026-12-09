"use client";

import { Fragment, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import type { SourcedLetter } from "@/lib/letters/sourced";
import { Marked, letterParagraphs } from "./Paper";

/* A letter where every line has a source. Words that come from your resume are yellow; the
   resume line they come from sits in the margin beside the paragraph, cut from your resume.
   Anything the resume doesn't back gets a red wavy pen line and a note saying why.
   On a narrow screen the letter reflows to reading size and its sources sit under each paragraph. */

export interface LetterRow {
  id: string;
  content: string;
  tone: string;
  length: string;
  created_at: string;
  sourced?: SourcedLetter | null;
}

const norm = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const SECTION: Record<string, string> = { experience: "Experience", projects: "Projects", education: "Education", skills: "Skills", summary: "Summary" };
const STOP = new Set("a an and the of in on at to for with by from as or my i me our is was were be".split(" "));

/**
 * The longest run of the line's words that the phrase also uses, as the line writes it:
 * one stretch of highlighter on the strip, not a scatter of single words.
 */
function sharedSpan(line: string, phrase: string): string | null {
  const key = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}+#]/gu, "").replace(/(ed|ing|s)$/, "");
  const want = new Set(phrase.split(/\s+/).map(key).filter(Boolean));
  const toks = [...line.matchAll(/\S+/g)];
  let best: [number, number] | null = null;
  let start = -1;
  const close = (end: number) => {
    if (start < 0) return;
    // a run must hold at least one word that matters
    const inside = toks.slice(start, end).some((t) => !STOP.has(key(t[0])) && key(t[0]).length > 1);
    if (inside && (!best || end - start > best[1] - best[0])) best = [start, end];
    start = -1;
  };
  toks.forEach((t, i) => {
    const k = key(t[0]);
    if (k && want.has(k)) {
      if (start < 0) start = i;
    } else if (k) close(i);
  });
  close(toks.length);
  if (!best) return null;
  const [a, b] = best as [number, number];
  const from = toks[a].index!;
  const last = toks[b - 1];
  return line.slice(from, last.index! + last[0].length).replace(/[.,;:•·]+$/, "");
}

interface Para {
  text: string;
  /** [start, end] in `text`; `line` is the resume line a yellow phrase comes from, `red` why a red one isn't backed. */
  marks: { a: number; b: number; red?: string; line?: string }[];
  strips: { line: string; section: string; words: string[] }[];
  red: { phrase: string; why: string }[];
}

/** The letter's paragraphs with what to mark in each, and the resume lines behind each. */
export function useLetter(letter: LetterRow | null) {
  return useMemo(() => {
    if (!letter) return null;
    const all = letterParagraphs(letter.content);
    const src = letter.sourced?.paragraphs || [];
    const paras: Para[] = all.map((text) => {
      const s = src.find((p) => norm(p.text) === norm(text));
      const marks: Para["marks"] = [];
      const lower = text.toLowerCase();
      const take = (phrase: string, red?: string, line?: string) => {
        const a = lower.indexOf(phrase.toLowerCase());
        if (a < 0) return;
        const b = a + phrase.length;
        if (marks.some((m) => a < m.b && b > m.a)) return;
        marks.push({ a, b, red, line });
      };
      (s?.unsupported || []).forEach((u) => take(u.phrase, u.why));
      // What's plain to see isn't marked: a degree, a school, a job title, an employer, dates.
      // Those come from education lines and entry headers ("Data Analyst Intern · June 2026 – …",
      // "Halden Analytics • Lakeside, CA", "Group project"): short lines that say who and when.
      const plain = (x: { section: string; line: string }) =>
        x.section === "education" || /\s·\s/.test(x.line) || (x.section !== "skills" && x.line.split(/[\s•·,|]+/).filter(Boolean).length <= 5);
      (s?.sources || []).forEach((x) => !plain(x) && take(x.phrase, undefined, x.line));
      marks.sort((x, y) => x.a - y.a);
      // Two phrases from the same line a word apart read as one stretch of highlighter.
      for (let j = marks.length - 1; j > 0; j--) {
        const [x, y] = [marks[j - 1], marks[j]];
        if (x.line && x.line === y.line && /^[^.!?;]{0,5}$/.test(text.slice(x.b, y.a))) {
          x.b = y.b;
          marks.splice(j, 1);
        }
      }
      const strips: Para["strips"] = [];
      (s?.sources || []).forEach((x) => {
        if (plain(x)) return;
        const span = sharedSpan(x.line, x.phrase);
        const had = strips.find((t) => t.line === x.line);
        if (had) {
          if (span) had.words.push(span);
        }
        else strips.push({ line: x.line, section: x.section, words: span ? [span] : [] });
      });
      return { text, marks, strips, red: s?.unsupported || [] };
    });
    const sourced = !!letter.sourced;
    const reds = paras.reduce((n, p) => n + p.red.length, 0);
    const words = paras.slice(1, -1).reduce((n, p) => n + p.text.split(/\s+/).length, 0);
    const gap = (letter.sourced?.gaps || []).find((g) => letter.content.toLowerCase().includes(g.toLowerCase()));
    return { paras, sourced, reds, words, gap };
  }, [letter]);
}

function Text({ p, k, active }: { p: Para; k: number; active?: string | null }) {
  if (!p.marks.length) return <>{p.text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  p.marks.forEach((m, i) => {
    if (m.a > at) out.push(<Fragment key={`t${i}`}>{p.text.slice(at, m.a)}</Fragment>);
    out.push(
      m.red ? (
        <span key={`m${i}`} className={`dk-red ${active === `${k}-${i}` ? "dk-act" : ""}`} title={m.red} data-m={`${k}-${i}`}>
          {p.text.slice(m.a, m.b)}
        </span>
      ) : (
        <mark key={`m${i}`} data-p={k} data-m={`${k}-${i}`} className={active === `${k}-${i}` ? "dk-act" : undefined}>
          {p.text.slice(m.a, m.b)}
        </mark>
      )
    );
    at = m.b;
  });
  if (at < p.text.length) out.push(<Fragment key="end">{p.text.slice(at)}</Fragment>);
  return <>{out}</>;
}

function Strips({ p }: { p: Para }) {
  return (
    <>
      {p.strips.map((s, i) => (
        <div className="dk-strip" key={i}>
          <small>{SECTION[s.section] || "Resume"}</small>
          <Marked text={s.line} marks={s.words} />
        </div>
      ))}
      {p.red.map((r, i) => (
        <p className="dk-rednote" key={`r${i}`}>
          <b>{r.phrase}</b> {r.why}
        </p>
      ))}
    </>
  );
}

/** The letter on its page. `narrow` reflows it to reading size with its sources inline. */
export function LetterPage({
  letter,
  name,
  contact,
  date,
  narrow,
  label,
  editing,
  onEdit,
  sources = true,
  className = "",
  style,
  active,
  copy,
}: {
  letter: LetterRow;
  name?: string;
  contact?: string;
  date: string;
  narrow?: boolean;
  label: string;
  /** The page is the editor: its paragraphs become editable in place. */
  editing?: boolean;
  /** Clicking the page asks to edit it. */
  onEdit?: () => void;
  /** On a narrow screen, list each paragraph's resume lines under it. */
  sources?: boolean;
  className?: string;
  style?: CSSProperties;
  /** The phrase whose source is being shown. */
  active?: string | null;
  /** A second drawing of the page (its lower half, when the page opens): no ids, hidden from readers. */
  copy?: boolean;
}) {
  const model = useLetter(letter);
  if (!model) return null;
  return (
    <article
      className={`dk-page dk-lpage ${narrow ? "dk-reflow" : ""} ${editing ? "dk-editing" : onEdit ? "dk-editable" : ""} ${className}`}
      style={style}
      aria-label={copy ? undefined : label}
      aria-hidden={copy || undefined}
      onClick={!editing && onEdit ? onEdit : undefined}
    >
      <div className="dk-doc dk-letter">
        {(name || contact) && (
          <div className="dk-from">
            {name && <b>{name}</b>}
            {contact && <span>{contact}</span>}
          </div>
        )}
        <div className="dk-date">{date}</div>
        {model.paras.map((p, i) => (
          <Fragment key={i}>
            {editing ? (
              <p id={`dk-lp-${i}`} data-edit contentEditable suppressContentEditableWarning spellCheck>
                {p.text}
              </p>
            ) : (
              <p id={copy ? undefined : `dk-lp-${i}`}>
                <Text p={p} k={i} active={active} />
              </p>
            )}
            {narrow && !editing && p.red.length > 0 && (
              <div className="dk-inline dk-inline-red" onClick={(e) => e.stopPropagation()}>
                {p.red.map((r, j) => (
                  <p className="dk-rednote" key={j}>
                    <b>{r.phrase}</b> {r.why}
                  </p>
                ))}
              </div>
            )}
            {narrow && sources && !editing && p.strips.length > 0 && (
              <details className="dk-inline" onClick={(e) => e.stopPropagation()}>
                <summary>
                  {p.strips.length} {p.strips.length === 1 ? "line" : "lines"} from your resume
                </summary>
                <Strips p={{ ...p, red: [] }} />
              </details>
            )}
          </Fragment>
        ))}
      </div>
    </article>
  );
}

/** Beside the page: each paragraph's resume lines, level with the paragraph. */
export function LetterMargin({ letter, page }: { letter: LetterRow; page?: string }) {
  const model = useLetter(letter);
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const margin = ref.current;
    if (!margin) return;
    const place = () => {
      const base = margin.getBoundingClientRect().top;
      let last = 34;
      margin.querySelectorAll<HTMLElement>("[data-at]").forEach((g) => {
        const a = document.getElementById(g.dataset.at!);
        if (!a) return;
        const y = Math.max(a.getBoundingClientRect().top - base, last + 14);
        g.style.top = `${y}px`;
        last = y + g.offsetHeight;
      });
      margin.style.minHeight = `${last + 40}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(document.body);
    const t = setTimeout(place, 400);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [model, page]);
  if (!model) return null;
  return (
    <aside className="dk-margin dk-lmargin" ref={ref} aria-label="Where each line comes from">
      {model.sourced && (
        <div className="dk-key">
          <span className="dk-ky">From your resume</span>
          {model.reds > 0 && <span className="dk-kr">Not on your resume</span>}
        </div>
      )}
      {model.paras.map((p, i) =>
        p.strips.length || p.red.length ? (
          <div className="dk-lgrp" key={i} data-at={`dk-lp-${i}`}>
            <Strips p={p} />
          </div>
        ) : null
      )}
      {model.gap && (
        <p className="dk-lgap" data-at={`dk-lp-${model.paras.findIndex((p) => p.text.toLowerCase().includes(model.gap!.toLowerCase()))}`}>
          {model.gap} is named as a gap, not claimed.
        </p>
      )}
    </aside>
  );
}
