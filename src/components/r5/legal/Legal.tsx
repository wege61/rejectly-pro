"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import type { LegalSection } from "@/components/legal/LegalPage";
import { TERMS, TERMS_UPDATED } from "@/components/legal/terms";
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from "@/components/legal/privacy";
import { Foot, PillText, Shell } from "../Shell";

/*
 * /privacy and /terms: formal. A real title, the date it was last updated, one plain
 * paragraph, then numbered sections, each opening with a one-line summary; the text after it
 * is what applies. No handwriting, no motion beyond reading. Desktop: the two documents and
 * a contents list stay beside the text. The pill names the section you're in; on tablets and
 * phones it opens the contents.
 */

type Doc = "privacy" | "terms";

const DOCS: { key: Doc; label: string; href: string }[] = [
  { key: "privacy", label: "Privacy Policy", href: ROUTES.PUBLIC.PRIVACY },
  { key: "terms", label: "Terms of Service", href: ROUTES.PUBLIC.TERMS },
];

const INTRO: Record<Doc, string> = {
  privacy:
    "This Privacy Policy explains how Bulbul Labs LLC (“Rejectly”, “we”, “us”) collects, uses and shares personal data when you use rejectly.pro (the “Service”), and the choices you have. Each section begins with a short summary; the text that follows it is the policy.",
  terms:
    "These Terms of Service govern your use of rejectly.pro (the “Service”), operated by Bulbul Labs LLC. Please read them carefully. Each section begins with a short summary; the text that follows it is binding.",
};

const MAIL: Record<Doc, string> = { privacy: "privacy@rejectly.pro", terms: "legal@rejectly.pro" };

const Root = styled(Shell)`
.lg { max-width: 1100px; margin: 0 auto; padding: 18vh 32px 12vh; display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 72px; align-items: start; }
.nav { position: sticky; top: 96px; max-height: calc(100vh - 120px); overflow: auto; scrollbar-width: none; font-size: 14px; line-height: 1.4; }
.docs { display: grid; gap: 2px; padding-bottom: 16px; margin-bottom: 16px; border-bottom: 1px solid rgba(13,14,16,.1); }
.docs a { padding: 5px 0; font-size: 15px; color: var(--ink-3); text-decoration: none; }
.docs a[aria-current] { color: var(--ink); font-weight: 600; }
.toc ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 1px; }
.toc a { display: grid; grid-template-columns: 24px 1fr; padding: 5px 0; color: var(--ink-3); text-decoration: none; }
.toc a span { font-variant-numeric: tabular-nums; }
.toc a[aria-current], .toc a:hover { color: var(--ink); }
.doc { min-width: 0; }
.doc h1 { margin: 0; font: 700 clamp(40px, 4.6vw, 64px)/1 var(--ui); letter-spacing: -.045em; }
.doc .dt { margin: 14px 0 0; font-size: 15px; color: var(--ink-3); }
.doc .intro { margin: 28px 0 0; max-width: 680px; font-size: 19px; line-height: 1.55; color: var(--ink-2); }
.sec { margin-top: 56px; padding-top: 28px; border-top: 1px solid rgba(13,14,16,.1); max-width: 720px; scroll-margin-top: 90px; }
.sec h2 { margin: 0; font: 700 24px/1.2 var(--ui); letter-spacing: -.02em; }
.sec h2 a { color: inherit; text-decoration: none; }
.sec h2 span { margin-right: 10px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.sec .sum { margin: 12px 0 18px; font: 600 18px/1.45 var(--ui); }
.sec .tx { font-size: 16.5px; line-height: 1.7; color: #2c2e33; }
.sec .tx p { margin: 0 0 14px; }
.sec .tx p.caps { font-size: 14px; line-height: 1.65; text-transform: uppercase; }
.sec .tx ul { margin: 0 0 14px; padding-left: 20px; }
.sec .tx li { margin: 4px 0; }
.sec .tx a { color: var(--ink); text-underline-offset: 3px; }
.sec .tx dl { margin: 0 0 14px; }
.sec .tx dl div { display: grid; grid-template-columns: 170px 1fr; gap: 16px; padding: 10px 0; border-top: 1px solid rgba(13,14,16,.08); }
.sec .tx dt { font-weight: 600; color: var(--ink); }
.sec .tx dd { margin: 0; }
.sec .tx table { width: 100%; margin: 6px 0 16px; border-collapse: collapse; font-size: 15px; }
.sec .tx th, .sec .tx td { padding: 8px 10px 8px 0; border-bottom: 1px solid rgba(13,14,16,.1); text-align: left; vertical-align: top; }
.sec .tx td:first-child { font-weight: 600; color: var(--ink); }
.end { margin: 48px 0 0; padding-top: 22px; border-top: 1px solid rgba(13,14,16,.1); font-size: 14px; color: var(--ink-3); }
.end a { color: inherit; }
.ctn { display: none; }
.lsheet { position: fixed; left: 50%; bottom: calc(max(22px, env(safe-area-inset-bottom)) + 74px); z-index: 39; width: min(580px, calc(100% - 28px)); max-height: min(64vh, 560px); overflow: auto; padding: 18px 20px 12px; border-radius: 22px; transform: translateX(-50%); background: #fff; box-shadow: 0 0 0 .5px rgba(0,0,0,.1), 0 24px 60px -20px rgba(0,0,0,.4); }
.lsheet ol { list-style: none; margin: 0; padding: 0; }
.lsheet a { display: grid; grid-template-columns: 26px 1fr; padding: 10px 0; border-top: 1px solid rgba(13,14,16,.06); font-size: 15.5px; color: var(--ink-2); text-decoration: none; }
.lsheet a[aria-current] { font-weight: 600; color: var(--ink); }
@media (max-width: 999px) {
  .lg { grid-template-columns: minmax(0, 1fr); gap: 28px; padding: 14vh 20px 10vh; }
  .nav { position: static; max-height: none; }
  .toc { display: none; }
  .docs { grid-auto-flow: column; justify-content: start; gap: 22px; }
  .ctn { display: inline-flex; }
  .pill .oth { display: none; }
}
@media (max-width: 560px) {
  .sec .tx dl div { grid-template-columns: 1fr; gap: 2px; }
  .sec .tx table, .sec .tx tbody, .sec .tx tr, .sec .tx td { display: block; }
  .sec .tx thead { display: none; }
  .sec .tx tr { padding: 10px 0; border-bottom: 1px solid rgba(13,14,16,.08); }
  .sec .tx td { padding: 2px 0; border: 0; }
}
@media print {
  .lg { display: block; padding: 0; }
  .nav { display: none; }
}
`;

function Legal({ doc, updated, sections }: { doc: Doc; updated: string; sections: LegalSection[] }) {
  const title = DOCS.find((d) => d.key === doc)!.label;
  const other = DOCS.find((d) => d.key !== doc)!;
  const [current, setCurrent] = useState(0);
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetBtn = useRef<HTMLButtonElement>(null);

  // the section in the upper third of the screen is the current one
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let k = 0;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) k = i;
      });
      setCurrent(k);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [sections]);

  useEffect(() => {
    if (!sheet) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!sheetRef.current?.contains(t) && !sheetBtn.current?.contains(t)) setSheet(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSheet(false);
      sheetBtn.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [sheet]);

  const list = (
    <ol>
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} aria-current={current === i ? "true" : undefined} onClick={() => setSheet(false)}>
            <span>{i + 1}.</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  const s = sections[current];
  const pill = (
    <>
      <PillText k={`k${current}`} b={s ? `${current + 1}. ${s.title}` : title} s={`${title}, last updated ${updated}`} />
      <button ref={sheetBtn} type="button" className="btn two ctn" aria-expanded={sheet} aria-controls="lg-sheet" onClick={() => setSheet((v) => !v)}>
        Contents
      </button>
      <Link className="btn two oth" href={other.href}>
        {other.key === "terms" ? "Terms" : "Privacy"}
      </Link>
    </>
  );

  return (
    <Root current="" pill={pill}>
      <div className="lg">
        <nav className="nav" aria-label="Legal documents and contents">
          <div className="docs">
            {DOCS.map((d) => (
              <Link key={d.key} href={d.href} aria-current={d.key === doc ? "page" : undefined}>
                {d.label}
              </Link>
            ))}
          </div>
          <div className="toc">{list}</div>
        </nav>
        <article className="doc">
          <h1>{title}</h1>
          <p className="dt">Last updated {updated}</p>
          <p className="intro">{INTRO[doc]}</p>
          {sections.map((sec, i) => (
            <section key={sec.id} id={sec.id} className="sec" aria-labelledby={`${sec.id}-t`}>
              <h2 id={`${sec.id}-t`}>
                <a href={`#${sec.id}`}>
                  <span>{i + 1}.</span>
                  {sec.title}
                </a>
              </h2>
              <p className="sum">{sec.short}</p>
              <div className="tx">{sec.body}</div>
            </section>
          ))}
          <p className="end">
            Bulbul Labs LLC · <a href={`mailto:${MAIL[doc]}`}>{MAIL[doc]}</a>
          </p>
        </article>
      </div>
      {sheet && (
        <div className="lsheet" id="lg-sheet" ref={sheetRef} role="dialog" aria-label="Contents">
          {list}
        </div>
      )}
      <Foot />
    </Root>
  );
}

export const Terms = () => <Legal doc="terms" updated={TERMS_UPDATED} sections={TERMS} />;
export const Privacy = () => <Legal doc="privacy" updated={PRIVACY_UPDATED} sections={PRIVACY_SECTIONS} />;
