"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { PublicFoot, PublicShell } from "@/components/public/Public";

/*
 * /privacy and /terms: a formal document. The real title, the date it was last
 * updated, one plain paragraph, then numbered sections. Each section opens with a
 * one-line summary; the page says the text after it is what applies.
 * Desktop: the two documents and a contents list stay beside the text.
 * Tablet and phone: the documents are two tabs, the contents open from the pill.
 */

export interface LegalSection {
  id: string;
  title: string;
  short: string;
  body: ReactNode;
}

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

const Page = styled.div`
  padding: calc(112px + env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) 120px max(20px, env(safe-area-inset-left, 0px));

  .lg-w { max-width: 1080px; margin: 0 auto; display: grid; grid-template-columns: 232px minmax(0, 1fr); gap: 72px; align-items: start; }
  .lg-nav { position: sticky; top: 92px; max-height: calc(100vh - 120px); overflow: auto; scrollbar-width: none; font-size: 14px; line-height: 1.4; }
  .lg-docs { display: grid; gap: 2px; padding-bottom: 18px; margin-bottom: 18px; border-bottom: 1px solid var(--line); }
  .lg-docs a { padding: 5px 0; font-size: 15px; color: var(--ink-3); text-decoration: none; }
  .lg-docs a[aria-current] { font-weight: 600; color: var(--ink); }
  .lg-docs a:hover { color: var(--ink); }

  .lg-toc h2 { margin: 0 0 8px; font: 600 13px var(--ui); color: var(--ink-3); }
  .lg-toc ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 1px; }
  .lg-toc a { display: grid; grid-template-columns: 24px 1fr; padding: 5px 0 5px 10px; margin-left: -10px; border-left: 2px solid transparent; color: var(--ink-3); text-decoration: none; }
  .lg-toc a span { color: #9a9da4; }
  .lg-toc a:hover { color: var(--ink); }
  .lg-toc a[aria-current] { color: var(--ink); border-left-color: var(--ink); }

  .lg-doc { max-width: 700px; min-width: 0; }
  .lg-doc h1 { margin: 0; font: 700 44px/1.08 var(--ui); letter-spacing: -0.025em; color: var(--ink); }
  .lg-date { margin: 12px 0 0; font-size: 15px; color: var(--ink-3); }
  .lg-intro { margin: 26px 0 0; font-size: 17px; line-height: 1.65; color: var(--ink-2); }

  .lg-sec { margin-top: 34px; padding: 34px 0 6px; border-top: 1px solid var(--line); scroll-margin-top: 92px; }
  .lg-sec h2 { margin: 0 0 12px; font: 600 22px/1.3 var(--ui); letter-spacing: -0.012em; color: var(--ink); }
  .lg-sec h2 a { color: inherit; text-decoration: none; }
  .lg-sum { margin: 0 0 16px; padding: 12px 16px; border-radius: 10px; font-size: 15.5px; line-height: 1.55; color: var(--ink-2); background: rgba(13, 14, 16, 0.035); }
  .lg-sum b { font-weight: 600; color: var(--ink); }

  .lg-body { font-size: 16px; line-height: 1.7; color: var(--ink-2); }
  .lg-body p { margin: 0 0 14px; }
  .lg-body p.caps { font-size: 14px; line-height: 1.65; text-transform: uppercase; }
  .lg-body ul { margin: 0 0 14px; padding-left: 20px; list-style: disc; }
  .lg-body li { margin: 4px 0; }
  .lg-body li::marker { color: var(--ink-3); }
  .lg-body a { color: var(--ink); text-decoration: underline; text-decoration-color: rgba(13, 14, 16, 0.3); text-underline-offset: 3px; }
  .lg-body a:hover { text-decoration-color: var(--ink); }
  .lg-body dl { margin: 0 0 14px; }
  .lg-body dl div { display: grid; grid-template-columns: 170px 1fr; gap: 16px; padding: 10px 0; border-top: 1px solid rgba(13, 14, 16, 0.08); }
  .lg-body dt { font-weight: 600; color: var(--ink); }
  .lg-body dd { margin: 0; }
  .lg-body table { width: 100%; margin: 6px 0 16px; border-collapse: collapse; font-size: 15px; line-height: 1.5; }
  .lg-body th { padding: 8px 12px 8px 0; text-align: left; font-weight: 600; color: var(--ink); border-bottom: 1px solid rgba(13, 14, 16, 0.2); }
  .lg-body td { padding: 10px 12px 10px 0; vertical-align: top; border-bottom: 1px solid rgba(13, 14, 16, 0.08); }
  .lg-body td:first-child { font-weight: 600; color: var(--ink); white-space: nowrap; }

  .lg-foot { margin: 40px 0 0; padding-top: 22px; border-top: 1px solid var(--line); font-size: 14px; color: var(--ink-3); }
  .lg-foot a { color: inherit; }

  .lg-tabs { display: none; }

  @media (max-width: 999px) {
    .lg-w { display: block; max-width: 680px; }
    .lg-nav { display: none; }
    .lg-tabs { display: flex; gap: 6px; margin-bottom: 26px; }
    .lg-tabs a { padding: 7px 13px; border-radius: 999px; font-size: 14px; color: var(--ink-3); text-decoration: none; background: rgba(13, 14, 16, 0.05); }
    .lg-tabs a[aria-current] { color: #fff; background: var(--ink); }
  }

  @media (max-width: 560px) {
    padding-top: calc(88px + env(safe-area-inset-top, 0px));
    .lg-doc h1 { font-size: 34px; }
    .lg-intro { font-size: 16px; }
    .lg-sec { margin-top: 28px; padding-top: 28px; }
    .lg-sec h2 { font-size: 19px; }
    .lg-body { font-size: 15.5px; }
    .lg-body dl div { grid-template-columns: 1fr; gap: 2px; }
    .lg-body td:first-child { white-space: normal; }
    .lg-body table, .lg-body tbody, .lg-body tr, .lg-body td { display: block; }
    .lg-body thead { display: none; }
    .lg-body tr { padding: 10px 0; border-bottom: 1px solid rgba(13, 14, 16, 0.08); }
    .lg-body td { padding: 2px 0; border: 0; }
  }

  @media print {
    padding: 0;
    .lg-w { display: block; }
    .lg-nav, .lg-tabs { display: none; }
    .lg-sec { break-inside: avoid-page; }
  }
`;

/* Print on desktop, Contents on tablets and phones. */
const Pane = styled.div`
  .lg-contents { display: none; }
  @media (max-width: 999px) {
    .lg-print { display: none; }
    .lg-contents { display: inline-flex; }
  }
`;

/* The contents, opened from the pill on tablets and phones. */
const Sheet = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(max(22px, env(safe-area-inset-bottom)) + 74px);
  z-index: 49;
  width: min(640px, calc(100% - 28px));
  max-height: min(64vh, 560px);
  overflow: auto;
  padding: 18px 20px 12px;
  border-radius: 22px;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.94);
  -webkit-backdrop-filter: blur(24px) saturate(1.6);
  backdrop-filter: blur(24px) saturate(1.6);
  box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 24px 60px -20px rgba(0, 0, 0, 0.4);
  animation: lg-up 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  @keyframes lg-up { from { opacity: 0; transform: translate(-50%, 10px); } }
  @media (prefers-reduced-motion: reduce) { animation: none; }

  h2 { margin: 0 0 6px; font: 600 13px var(--ui); color: var(--ink-3); }
  ol { list-style: none; margin: 0; padding: 0; }
  a { display: grid; grid-template-columns: 26px 1fr; padding: 10px 0; border-top: 1px solid rgba(13, 14, 16, 0.06); font-size: 15.5px; color: var(--ink-2); text-decoration: none; }
  a span { color: #9a9da4; }
  a[aria-current] { font-weight: 600; color: var(--ink); }
`;

export function LegalPage({ doc, updated, sections }: { doc: Doc; updated: string; sections: LegalSection[] }) {
  const title = DOCS.find((d) => d.key === doc)!.label;
  const [current, setCurrent] = useState(sections[0]?.id);
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetBtn = useRef<HTMLButtonElement>(null);

  // The section in the upper third of the screen is the current one.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    const onScroll = () => {
      const line = window.innerHeight * 0.35;
      let id = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) id = el.id;
      setCurrent(id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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

  const list = sections.map((s, i) => (
    <li key={s.id}>
      <a href={`#${s.id}`} aria-current={current === s.id ? "true" : undefined} onClick={() => setSheet(false)}>
        <span>{i + 1}.</span>
        {s.title}
      </a>
    </li>
  ));

  const docLinks = DOCS.map((d) => (
    <Link key={d.key} href={d.href} aria-current={d.key === doc ? "page" : undefined}>
      {d.label}
    </Link>
  ));

  const pill = (
    <Pane className="pb-pane">
      <span className="pb-tx">
        <b>{title}</b>
        <small>Last updated {updated}</small>
      </span>
      <button type="button" className="pb-btn two lg-print" onClick={() => window.print()}>
        Print
      </button>
      <button
        ref={sheetBtn}
        type="button"
        className="pb-btn two lg-contents"
        aria-expanded={sheet}
        aria-controls="lg-sheet"
        onClick={() => setSheet((s) => !s)}
      >
        Contents
      </button>
    </Pane>
  );

  return (
    <PublicShell current="home" pill={pill}>
      <Page>
        <div className="lg-w">
          <nav className="lg-nav" aria-label="Legal documents and contents">
            <div className="lg-docs">{docLinks}</div>
            <div className="lg-toc">
              <h2>On this page</h2>
              <ol>{list}</ol>
            </div>
          </nav>
          <article className="lg-doc">
            <div className="lg-tabs">{docLinks}</div>
            <h1>{title}</h1>
            <p className="lg-date">Last updated {updated}</p>
            <p className="lg-intro">{INTRO[doc]}</p>
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="lg-sec" aria-labelledby={`${s.id}-t`}>
                <h2 id={`${s.id}-t`}>
                  <a href={`#${s.id}`}>
                    {i + 1}. {s.title}
                  </a>
                </h2>
                <p className="lg-sum">
                  <b>Summary.</b> {s.short}
                </p>
                <div className="lg-body">{s.body}</div>
              </section>
            ))}
            <p className="lg-foot">
              Bulbul Labs LLC · <a href={`mailto:${MAIL[doc]}`}>{MAIL[doc]}</a>
            </p>
          </article>
        </div>
      </Page>
      {sheet && (
        <Sheet id="lg-sheet" ref={sheetRef} role="dialog" aria-label="Contents">
          <h2>On this page</h2>
          <ol>{list}</ol>
        </Sheet>
      )}
      <PublicFoot />
    </PublicShell>
  );
}

export default LegalPage;
