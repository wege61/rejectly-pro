"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { useReducedMotion } from "framer-motion";
import { ROUTES } from "@/lib/constants";
import type { ArticleSection } from "@/lib/blogArticle";
import { PublicFoot, PublicShell } from "@/components/public/Public";
import { guideTitle, type GuideListItem } from "./topics";

/*
 * A guide. It opens on its own picture; the page slides up over the picture's
 * lower edge and the text is set on it. On wide screens the sections sit in the
 * left margin. The pill counts down the minutes left and draws the reading
 * progress along its top edge. At the end, one next guide, with its picture.
 */

export interface GuideArticleData {
  slug: string;
  title: string;
  excerpt: string;
  category: string | null;
  date: string;
  isoDate: string;
  readingMinutes: number | null;
  image: string | null;
  imageAlt: string | null;
  author: string;
  html: string;
  sections: ArticleSection[];
}

const Root = styled.div`
  padding: calc(96px + env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) 0 max(20px, env(safe-area-inset-left, 0px));
  @media (max-width: 560px) { padding: calc(80px + env(safe-area-inset-top, 0px)) 10px 0; }

  .art { max-width: 1040px; margin: 0 auto; }
  .cover { position: relative; aspect-ratio: 1200 / 630; overflow: hidden; border-radius: 22px; background: #e8e8e4; }
  .cover img { object-fit: cover; }
  .row { position: relative; z-index: 2; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 700px) minmax(0, 1fr); gap: 36px; margin: -150px -120px 0; align-items: start; }
  .row.flat { margin-top: 0; }
  .paper { grid-column: 2; position: relative; padding: 64px 76px 76px; background: #fff; box-shadow: var(--sheet-sh); }

  .toc { grid-column: 1; grid-row: 1; position: sticky; top: 104px; margin-top: 190px; justify-self: end; width: 200px; }
  .toc p { margin: 0 0 10px; font-size: 14px; color: var(--ink-3); }
  .toc ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .toc a { display: block; padding: 5px 0 5px 12px; border-left: 2px solid transparent; font-size: 14px; line-height: 1.35; color: var(--ink-3); text-decoration: none; }
  .toc a:hover { color: var(--ink); }
  .toc a[aria-current] { color: var(--ink); border-left-color: var(--ink); }

  .meta { margin: 0; font-size: 14px; color: var(--ink-3); }
  .meta a { color: var(--ink-2); text-decoration: none; }
  .meta a:hover { text-decoration: underline; text-underline-offset: 3px; }
  h1 { margin: 12px 0 0; font: 700 46px/1.06 var(--ui); letter-spacing: -0.04em; color: var(--ink); text-wrap: balance; }
  .dek { margin: 16px 0 0; font: 400 20px/1.5 var(--ui); color: var(--ink-2); text-wrap: pretty; }

  .body { margin-top: 36px; font: 400 18px/1.7 var(--ui); color: #26282c; overflow-wrap: break-word; }
  .body h2 { margin: 42px 0 0; font: 700 26px/1.2 var(--ui); letter-spacing: -0.02em; color: var(--ink); text-wrap: balance; scroll-margin-top: 90px; }
  .body h2:first-child { margin-top: 0; }
  .body h3 { margin: 28px 0 0; font: 600 20px/1.3 var(--ui); letter-spacing: -0.01em; color: var(--ink); scroll-margin-top: 90px; }
  .body p { margin: 14px 0 0; }
  .body strong, .body b { font-weight: 600; color: var(--ink); }
  .body a { color: var(--ink); text-decoration: underline; text-decoration-color: rgba(13, 14, 16, 0.35); text-underline-offset: 3px; }
  .body a:hover { text-decoration-color: var(--ink); }
  .body ul, .body ol { margin: 14px 0 0; padding: 0; display: grid; gap: 8px; }
  .body ul { list-style: none; }
  .body ul > li { position: relative; padding-left: 24px; }
  .body ul > li::before { content: ""; position: absolute; left: 6px; top: 0.72em; width: 5px; height: 5px; border-radius: 50%; background: var(--ink-3); }
  .body ol { padding-left: 24px; }
  .body ol > li::marker { font-weight: 600; color: var(--ink-3); }
  .body blockquote { margin: 26px 0 0; padding: 2px 0 2px 20px; border-left: 2px solid var(--ink); font-size: 19px; line-height: 1.55; color: var(--ink); }
  .body blockquote p:first-child { margin-top: 0; }
  .body code { padding: 1px 5px; border-radius: 4px; font: 500 0.88em var(--print); color: var(--ink); background: rgba(13, 14, 16, 0.05); }
  .body pre { margin: 22px 0 0; padding: 16px 18px; overflow-x: auto; border-radius: 6px; font: 500 14px/1.6 var(--print); color: var(--ink); background: rgba(13, 14, 16, 0.04); }
  .body pre code { padding: 0; background: none; }
  .body img { display: block; max-width: 100%; height: auto; margin: 26px auto 0; border-radius: 6px; }
  .body table { display: block; width: 100%; margin: 22px 0 0; overflow-x: auto; border-collapse: collapse; font-size: 15.5px; line-height: 1.5; }
  .body th, .body td { padding: 9px 12px 9px 0; border-bottom: 1px solid rgba(13, 14, 16, 0.1); text-align: left; vertical-align: top; }
  .body th { font-weight: 600; color: var(--ink); }
  .body hr { margin: 36px 0 0; border: 0; border-top: 1px solid rgba(13, 14, 16, 0.1); }

  .by { margin-top: 44px; padding-top: 18px; border-top: 1px solid rgba(13, 14, 16, 0.1); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 20px; font-size: 14px; color: var(--ink-3); }
  .by button { padding: 0; border: 0; background: none; font: 500 14px var(--ui); color: var(--ink-2); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

  .next { margin-top: 52px; padding-top: 24px; border-top: 1px solid rgba(13, 14, 16, 0.14); display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 22px; align-items: center; color: inherit; text-decoration: none; }
  .next .cv { display: block; position: relative; aspect-ratio: 1200 / 630; overflow: hidden; border-radius: 10px; background: #e8e8e4; }
  .next .cv img { object-fit: cover; transition: transform 0.9s cubic-bezier(0.25, 1, 0.5, 1); }
  .next:hover .cv img { transform: scale(1.03); }
  .next small { font-size: 14px; color: var(--ink-3); }
  .next b { display: block; margin-top: 4px; font: 600 21px/1.3 var(--ui); letter-spacing: -0.01em; color: var(--ink); }
  .next:focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }

  @media (max-width: 1199px) {
    .row { grid-template-columns: minmax(0, 1fr); margin: -60px 0 0; }
    .paper { grid-column: 1; margin: 0 24px; padding: 44px 40px; }
    .toc { display: none; }
  }
  @media (max-width: 999px) { .row { margin-top: -60px; } }
  @media (max-width: 560px) {
    .cover { border-radius: 14px; }
    .row { margin-top: -28px; }
    .paper { margin: 0 6px; padding: 28px 20px 36px; }
    h1 { font-size: 31px; }
    .dek { font-size: 18px; }
    .body { font-size: 16.5px; }
    .next { grid-template-columns: 110px minmax(0, 1fr); gap: 14px; }
    .next b { font-size: 17px; }
  }
`;

/* Reading progress along the top of the pill. */
const Bar = styled.span`
  position: absolute;
  left: 26px;
  right: 26px;
  top: 0;
  height: 2.5px;
  overflow: hidden;
  border-radius: 2px;
  background: rgba(13, 14, 16, 0.07);

  i { display: block; width: 100%; height: 100%; background: var(--ink); transform-origin: 0 0; transform: scaleX(var(--read, 0)); }
`;

const Toast = styled.div<{ $on: boolean }>`
  position: fixed;
  left: 50%;
  bottom: calc(max(22px, env(safe-area-inset-bottom)) + 76px);
  z-index: 60;
  padding: 10px 16px;
  border-radius: 999px;
  font: 500 14px var(--ui);
  color: #fff;
  background: var(--ink);
  transform: translate(-50%, ${(p) => (p.$on ? "0" : "8px")});
  opacity: ${(p) => (p.$on ? 1 : 0)};
  pointer-events: none;
  transition: opacity 0.2s, transform 0.2s;
`;

export function GuideArticle({ article, related }: { article: GuideArticleData; related: GuideListItem[] }) {
  const reduce = useReducedMotion();
  const title = guideTitle(article.slug, article.title);
  const minutes = article.readingMinutes ?? 0;
  const [left, setLeft] = useState(minutes);
  const [current, setCurrent] = useState(article.sections[0]?.id ?? "");
  const [toast, setToast] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const next = related[0];
  const url = `https://rejectly.pro${ROUTES.PUBLIC.BLOG_POST(article.slug)}`;

  // Progress (written straight to the bar), minutes left, and the section being read.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const body = bodyRef.current;
      if (!body) return;
      const r = body.getBoundingClientRect();
      const read = Math.max(0, Math.min(1, (window.innerHeight * 0.6 - r.top) / Math.max(1, r.height)));
      barRef.current?.style.setProperty("--read", String(read));
      setLeft(Math.ceil(minutes * (1 - read)));
      let cur = article.sections[0]?.id ?? "";
      for (const s of article.sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 140) cur = s.id;
      }
      setCurrent(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [article.sections, minutes]);

  const goTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: reduce ? "auto" : "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setToast("Link copied");
    } catch {
      setToast("Couldn’t copy. The link is in the address bar.");
    }
    window.setTimeout(() => setToast(""), 1800);
  };

  const pill = (
    <div className="pb-pane">
      <Bar ref={barRef} aria-hidden="true"><i /></Bar>
      <span className="pb-tx">
        <b>{left > 0 ? `${left} min left` : "Done"}</b>
        <small>See it on your own resume, free.</small>
      </span>
      <Link className="pb-btn" href={ROUTES.PUBLIC.ATS_CHECK}>Scan yours</Link>
    </div>
  );

  return (
    <PublicShell current="guides" pill={pill}>
      <Root>
        <div className="art">
          {article.image && (
            <div className="cover">
              <Image src={article.image} alt={article.imageAlt || ""} fill priority sizes="(min-width: 1080px) 1040px, 100vw" />
            </div>
          )}
          <div className={`row ${article.image ? "" : "flat"}`}>
            <article className="paper">
              <p className="meta">
                {article.category && <Link href={ROUTES.PUBLIC.BLOG}>{article.category}</Link>}
                {article.category && minutes ? " – " : ""}
                {minutes ? `${minutes} min read` : ""}
              </p>
              <h1>{title}</h1>
              {article.excerpt && <p className="dek">{article.excerpt}</p>}
              <div ref={bodyRef} className="body article-content" itemProp="articleBody" dangerouslySetInnerHTML={{ __html: article.html }} />
              <div className="by">
                <span>
                  By {article.author}
                  {article.date && <>, <time dateTime={article.isoDate}>{article.date}</time></>}
                </span>
                <button type="button" onClick={copyLink}>Copy link</button>
              </div>
              {next && (
                <Link className="next" href={ROUTES.PUBLIC.BLOG_POST(next.slug)}>
                  <span className="cv">{next.image && <Image src={next.image} alt="" fill sizes="220px" />}</span>
                  <span>
                    <small>Next</small>
                    <b>{guideTitle(next.slug, next.title)} →</b>
                  </span>
                </Link>
              )}
            </article>
            {article.sections.length > 1 && (
              <nav className="toc" aria-label="On this page">
                <p>On this page</p>
                <ul>
                  {article.sections.map((s) => (
                    <li key={s.id}>
                      <a href={`#${s.id}`} aria-current={current === s.id ? "location" : undefined} onClick={(e) => goTo(e, s.id)}>{s.text}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </Root>
      <div style={{ padding: "72px 20px 140px" }}>
        <PublicFoot />
      </div>
      <Toast $on={!!toast} role="status" aria-live="polite">{toast}</Toast>
    </PublicShell>
  );
}

export default GuideArticle;
