"use client";

import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import type { GeneratedCV } from "@/types/cv";
import { INK, contactLine, cvBlocks, ruleColor, type CVBlock } from "@/lib/pdf/cvLayout";
import { paperLines } from "@/lib/ats/annotate";

/* The pieces every desk page is made of: paper, its grade, the job's band. */

const CIRCLE = "M58 8 C 30 2, 6 14, 6 38 C 6 60, 34 70, 56 66 C 80 62, 90 44, 84 26 C 79 12, 62 4, 44 6";
export const PASS = 80;

export function Grade({ value, size, was, className = "" }: { value: number | null; size?: "xs" | "sm" | "lg"; was?: number | null; className?: string }) {
  const pending = value === null;
  const pass = !pending && value >= PASS;
  return (
    <div
      className={`dk-grade ${size ? `dk-${size}` : ""} ${pass ? "dk-pass" : ""} ${pending ? "dk-wait" : ""} ${className}`}
      role="img"
      aria-label={pending ? "Grading" : `${value} out of 100${was != null ? `, was ${was}` : ""}`}
    >
      {was != null && !pending && was !== value && <span className="dk-was">{was}</span>}
      <svg viewBox="0 0 92 74" aria-hidden="true">
        <path d={CIRCLE} />
      </svg>
      <b>{pending ? "…" : value}</b>
    </div>
  );
}

export function Band({ company, role, big, className = "", children }: { company: string; role: string; big?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div className={`dk-band ${big ? "dk-big" : ""} ${className}`}>
      <b>{company || role || "Job posting"}</b>
      {company && role && <i>{role}</i>}
      {children}
    </div>
  );
}

/** A real A4 page, scaled to the width it is given. */
export function Sheet({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => el.clientWidth && el.style.setProperty("--s", (el.clientWidth / 793.7).toFixed(4));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={`dk-sheet ${className}`} style={style} aria-hidden="true">
      <div className="dk-a4">{children}</div>
    </div>
  );
}

/** Highlights each `marks` phrase inside `text`. */
export function Marked({ text, marks }: { text: string; marks?: string[] }) {
  const list = (marks || []).filter((m) => m && m.trim().length > 1);
  if (!list.length) return <>{text}</>;
  const esc = list.map((m) => m.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
  // Whole words only, so "SQL" doesn't light up inside "MySQL".
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${esc.join("|")})(?![\\p{L}\\p{N}])`, "giu");
  return (
    <>
      {text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>))}
    </>
  );
}

/** Keys of the blocks of a resume, as CvDoc numbers them: "k" or "k.j" for a bullet. */
export type BlockKey = string;

/** What a page can carry besides its text: ids for threads, highlights, notes before a line, one lit line. */
export interface DocMarks {
  ids?: Map<BlockKey, string>;
  /** Words to highlight in a line. */
  marks?: Map<BlockKey, string[]>;
  /** A note shown just before a line (narrow screens: what the posting asks of it). */
  before?: Map<BlockKey, ReactNode>;
  /** The line being looked at. */
  hot?: BlockKey | null;
}

/**
 * A GeneratedCV drawn as the PDF draws it: the same blocks, order and type.
 * `changed` puts a change bar beside a block; `ids` gives a block an element id, for notes.
 */
export function CvDoc({ cv, blocks, changed, ids, marks, before, hot }: { cv: GeneratedCV; blocks?: CVBlock[]; changed?: Set<BlockKey> } & DocMarks) {
  const list = blocks ?? cvBlocks(cv);
  const theme = cv.themeColor || INK;
  const contact = contactLine(cv);
  const at = (key: BlockKey, base: string) => ({
    id: ids?.get(key),
    "data-k": key,
    className: `${base} ${changed?.has(key) ? "dk-chg" : ""} ${hot === key ? "dk-hot" : ""}`.trim(),
  });
  const T = (key: BlockKey, text: string) => (marks?.has(key) ? <Marked text={text} marks={marks.get(key)} /> : text);
  const pre = (key: BlockKey) => before?.get(key) ?? null;
  let afterSummary = false;
  return (
    <div className="dk-doc" style={{ "--theme": theme, "--rule": ruleColor(theme) } as CSSProperties}>
      {cv.contact?.name && <div {...at("nm", "dk-nm")}>{cv.contact.name}</div>}
      {contact && <div {...at("ct", "dk-ct")}>{contact}</div>}
      <div className="dk-dv" />
      {list.map((b, k) => {
        const key = String(k);
        switch (b.kind) {
          case "heading":
            afterSummary = b.section === "summary";
            return (
              <div key={k} {...at(key, "dk-dh")}>
                {b.text}
              </div>
            );
          case "paragraph": {
            const summary = afterSummary;
            afterSummary = false;
            return (
              <Fragment key={k}>
                {pre(key)}
                <div {...at(key, `dk-para ${summary ? "dk-summary" : ""}`)}>{T(key, b.text)}</div>
              </Fragment>
            );
          }
          case "row":
            return (
              <Fragment key={k}>
                {pre(key)}
                <div {...at(key, "dk-row")}>
                  <b>{T(key, b.left)}</b>
                  {b.right && <span>{b.right}</span>}
                </div>
              </Fragment>
            );
          case "sub":
            return (
              <Fragment key={k}>
                {pre(key)}
                <div {...at(key, `dk-sub ${b.bold ? "dk-bold" : ""}`)}>{T(key, b.text)}</div>
              </Fragment>
            );
          case "details":
            return (
              <Fragment key={k}>
                {pre(key)}
                <div {...at(key, "dk-details")}>{T(key, b.text)}</div>
              </Fragment>
            );
          case "bullets":
            return (
              <ul key={k}>
                {b.items.map((t, j) => (
                  <Fragment key={j}>
                    {pre(`${k}.${j}`) && <li className="dk-pre">{pre(`${k}.${j}`)}</li>}
                    <li {...at(`${k}.${j}`, "")}>{T(`${k}.${j}`, t)}</li>
                  </Fragment>
                ))}
              </ul>
            );
          case "entryEnd":
            return <div key={k} className={`dk-gap-${b.gap}`} aria-hidden="true" />;
        }
      })}
    </div>
  );
}

/** A resume as it was uploaded: its own lines, in the PDF's type. Lines are keyed by their index. */
export function PlainDoc({ text, ids, marks, before, hot }: { text: string } & DocMarks) {
  const lines = paperLines(text).slice(0, 80);
  return (
    <div className="dk-doc">
      {lines.map((l, i) => {
        const key = String(i);
        return (
          <Fragment key={i}>
            {before?.get(key) ?? null}
            <div
              id={ids?.get(key)}
              data-k={key}
              className={`dk-ln ${l.kind === "name" ? "dk-lname" : l.kind === "heading" ? "dk-lhead" : ""} ${hot === key ? "dk-hot" : ""}`}
            >
              {marks?.has(key) ? <Marked text={l.text} marks={marks.get(key)} /> : l.text}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

const GREETING = /^(dear|hello|hi|to whom|greetings|good (morning|afternoon)|sayın|merhaba|değerli)\b/i;

/**
 * The letter's paragraphs from the salutation on. The generator writes its own header
 * ("Name / Email | Phone / Today / Company Address"); the page writes a real one instead.
 */
export function letterParagraphs(content: string): string[] {
  let parts = content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 1) parts = content.split(/\n/).map((p) => p.trim()).filter(Boolean);
  const start = parts.findIndex((p) => GREETING.test(p));
  return start > 0 && start <= 6 ? parts.slice(start) : parts;
}

export function LetterDoc({ content, name, contact, date }: { content: string; name?: string; contact?: string; date?: string }) {
  return (
    <div className="dk-doc dk-letter">
      {(name || contact) && (
        <div className="dk-from">
          {name && <b>{name}</b>}
          {contact && <span>{contact}</span>}
        </div>
      )}
      {date && <div className="dk-date">{date}</div>}
      {letterParagraphs(content).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
