"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { useReducedMotion } from "framer-motion";
import { ROUTES } from "@/lib/constants";
import type { GuideArticleData } from "@/components/blog/GuideArticle";
import { guideTitle, type GuideListItem } from "@/components/blog/topics";
import { clamp } from "../kit";
import { Foot, Shell, useKit } from "../Shell";

/*
 * A guide. Its own picture is pinned behind the page and moves at half the page's speed,
 * dimming as the paper slides up over it. On wide screens the sections sit in the left
 * margin. The pill counts down the minutes left and draws the reading progress along its
 * top edge. At the end, one next guide, with its picture.
 */

const Root = styled(Shell)`
.cover { position: fixed; z-index: 0; left: 0; right: 0; top: 0; height: 78vh; overflow: hidden; }
.sig { position: fixed; left: 0; top: 0; width: 1px; height: 64px; background: none !important; pointer-events: none; }
.cover .mv { position: absolute; inset: 0; will-change: transform, filter; }
.cover .mv img { object-fit: cover; }
.cover::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(0,0,0,.25), rgba(0,0,0,0) 40%); }
.under { position: relative; z-index: 1; }
.row { position: relative; max-width: 1200px; margin: 0 auto; padding: 52vh 32px 0; display: grid; grid-template-columns: 220px minmax(0, 720px) minmax(0, 1fr); gap: 40px; }
.row.flat { padding-top: 120px; }
.paper { grid-column: 2; position: relative; padding: 64px 72px 76px; background: #fff; box-shadow: var(--sheet-sh); font: 400 18.5px/1.72 var(--ui); color: #26282c; }
.paper .meta { margin: 0; font-size: 14px; color: var(--ink-3); }
.paper .meta a { color: var(--ink-2); text-decoration: none; }
.paper h1 { margin: 12px 0 0; font: 700 clamp(34px, 3.8vw, 54px)/1.02 var(--ui); letter-spacing: -.04em; color: var(--ink); text-wrap: balance; }
.paper .dek { margin: 18px 0 0; font-size: 20px; line-height: 1.5; color: var(--ink-2); text-wrap: pretty; }

.body { margin-top: 36px; overflow-wrap: break-word; }
.body h2 { margin: 46px 0 12px; font: 700 28px/1.15 var(--ui); letter-spacing: -.025em; color: var(--ink); text-wrap: balance; scroll-margin-top: 90px; }
.body h2:first-child { margin-top: 0; }
.body h3 { margin: 32px 0 8px; font: 700 20px/1.25 var(--ui); color: var(--ink); scroll-margin-top: 90px; }
.body p { margin: 0 0 18px; }
.body strong, .body b { font-weight: 600; color: var(--ink); }
.body a { color: var(--ink); text-decoration: underline; text-decoration-color: rgba(13,14,16,.35); text-underline-offset: 3px; }
.body a:hover { text-decoration-color: var(--ink); }
.body ul, .body ol { margin: 0 0 18px; padding: 0; display: grid; gap: 8px; }
.body ul { list-style: none; }
.body ul > li { position: relative; padding-left: 24px; }
.body ul > li::before { content: ""; position: absolute; left: 6px; top: .72em; width: 5px; height: 5px; border-radius: 50%; background: var(--ink-3); }
.body ol { padding-left: 24px; }
.body ol > li::marker { font-weight: 600; color: var(--ink-3); }
.body blockquote { margin: 26px 0; padding: 2px 0 2px 20px; border-left: 2px solid var(--ink); font-size: 19px; line-height: 1.55; color: var(--ink); }
.body code { padding: 1px 5px; border-radius: 4px; font: 500 .88em var(--print); color: var(--ink); background: rgba(13,14,16,.05); }
.body pre { margin: 22px 0; padding: 16px 18px; overflow-x: auto; border-radius: 6px; font: 500 14px/1.6 var(--print); background: rgba(13,14,16,.04); }
.body pre code { padding: 0; background: none; }
.body img { display: block; max-width: 100%; height: auto; margin: 26px auto; border-radius: 6px; }
.body table { display: block; width: 100%; margin: 22px 0; overflow-x: auto; border-collapse: collapse; font-size: 15.5px; line-height: 1.5; }
.body th, .body td { padding: 9px 12px 9px 0; border-bottom: 1px solid rgba(13,14,16,.1); text-align: left; vertical-align: top; }
.body th { font-weight: 600; color: var(--ink); }
.body hr { margin: 36px 0; border: 0; border-top: 1px solid rgba(13,14,16,.1); }

.by { margin-top: 44px; padding-top: 18px; border-top: 1px solid rgba(13,14,16,.1); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 20px; font-size: 14px; color: var(--ink-3); }
.by button { padding: 0; border: 0; background: none; font: 500 14px var(--ui); color: var(--ink-2); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* the sections, in the left margin */
.toc { grid-column: 1; grid-row: 1; position: sticky; top: 104px; margin-top: 150px; justify-self: end; width: 220px; padding: 14px 16px 12px 6px; border-radius: 12px; background: var(--desk); }
.toc p { margin: 0 0 10px; font-size: 14px; color: var(--ink-3); }
.toc ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.toc a { display: block; padding: 5px 0 5px 12px; border-left: 2px solid transparent; font-size: 14px; line-height: 1.35; color: var(--ink-3); text-decoration: none; }
.toc a:hover { color: var(--ink); }
.toc a[aria-current] { color: var(--ink); border-left-color: var(--ink); }

.next { grid-column: 2; display: grid; grid-template-columns: 200px 1fr; gap: 24px; align-items: center; margin: 40px 0 0; text-decoration: none; }
.next .im { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: #e8e8e4; }
.next .im img { object-fit: cover; }
.next small { display: block; font-size: 14px; color: var(--ink-3); }
.next b { display: block; margin-top: 6px; font: 700 24px/1.2 var(--ui); letter-spacing: -.02em; }
.below { position: relative; z-index: 1; background: var(--desk); padding-top: 14vh; }
#pill .bar2 { --r: 0; }

@media (max-width: 1199px) {
  .row { grid-template-columns: minmax(0, 1fr); padding: 46vh 18px 0; }
  .paper, .next { grid-column: 1; }
  .paper { padding: 34px 24px 44px; font-size: 17.5px; }
  .toc { display: none; }
  .next { grid-template-columns: 110px 1fr; }
  .next b { font-size: 19px; }
}
`;

const Toast = styled.div<{ $on: boolean }>`
  position: fixed; left: 50%; bottom: calc(max(22px, env(safe-area-inset-bottom)) + 76px); z-index: 60;
  padding: 10px 16px; border-radius: 999px; font: 500 14px var(--ui); color: #fff; background: #0D0E10;
  transform: translate(-50%, ${(p) => (p.$on ? "0" : "8px")}); opacity: ${(p) => (p.$on ? 1 : 0)};
  pointer-events: none; transition: opacity .2s, transform .2s;
`;

export function Article({ article, related }: { article: GuideArticleData; related: GuideListItem[] }) {
  const reduce = useReducedMotion();
  const title = guideTitle(article.slug, article.title);
  const minutes = article.readingMinutes ?? 0;
  const [left, setLeft] = useState(-1);
  const [current, setCurrent] = useState(article.sections[0]?.id ?? "");
  const [toast, setToast] = useState("");
  const bar = useRef<HTMLSpanElement>(null);
  const next = related[0];
  const url = `https://rejectly.pro${ROUTES.PUBLIC.BLOG_POST(article.slug)}`;

  const ref = useKit((kit, root) => {
    const mv = root.querySelector<HTMLElement>(".cover .mv"), cover = root.querySelector<HTMLElement>(".sig");
    const paper = root.querySelector<HTMLElement>(".paper")!, body = root.querySelector<HTMLElement>(".body")!;
    let lastLeft = -2, lastCur = "";
    kit.each((y, vh) => {
      // the cover moves at half the page's speed and dims as the paper covers it
      if (mv) {
        mv.style.transform = `translate3d(0,${-y * 0.5}px,0) scale(${1 + (y / vh) * 0.06})`;
        mv.style.filter = `brightness(${1 - clamp(y / vh, 0, 1) * 0.35})`;
      }
      // the bar reads white over the picture
      cover?.classList.toggle("ink", paper.getBoundingClientRect().top > 64);
      const br = body.getBoundingClientRect(), r = clamp((vh * 0.5 - br.top) / Math.max(1, br.height), 0, 1);
      bar.current?.style.setProperty("--r", String(r));
      const l = r < 0.02 ? -1 : Math.max(0, Math.ceil(minutes * (1 - r)));
      if (l !== lastLeft) { lastLeft = l; setLeft(l); }
      let cur = article.sections[0]?.id ?? "";
      for (const s of article.sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 140) cur = s.id;
      }
      if (cur !== lastCur) { lastCur = cur; setCurrent(cur); }
    });
  });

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
    <>
      <span className="bar2" ref={bar} aria-hidden="true">
        <i />
      </span>
      <span className="tx">
        <b>{left < 0 ? (minutes ? `${minutes} min read` : "A guide") : left > 0 ? `${left} min left` : "Done"}</b>
        <small>See it on your own resume, free.</small>
      </span>
      <Link className="btn" href={ROUTES.PUBLIC.ATS_CHECK}>
        Scan yours
      </Link>
    </>
  );

  return (
    <Root current="guides" rootRef={ref} pill={pill}>
      {article.image && (
        <div className="cover" aria-hidden="true">
          <div className="mv">
            <Image src={article.image} alt="" fill priority sizes="100vw" />
          </div>
        </div>
      )}
      {article.image && <span className="sig" aria-hidden="true" />}
      <div className="under">
        <div className={`row ${article.image ? "" : "flat"}`}>
          <article className="paper">
            <p className="meta">
              {article.category && <Link href={ROUTES.PUBLIC.BLOG}>{article.category}</Link>}
              {article.category && minutes ? ", " : ""}
              {minutes ? `${minutes} min read` : ""}
            </p>
            <h1>{title}</h1>
            {article.excerpt && <p className="dek">{article.excerpt}</p>}
            <div className="body article-content" itemProp="articleBody" dangerouslySetInnerHTML={{ __html: article.html }} />
            <div className="by">
              <span>
                By {article.author}
                {article.date && (
                  <>
                    , <time dateTime={article.isoDate}>{article.date}</time>
                  </>
                )}
              </span>
              <button type="button" onClick={copyLink}>
                Copy link
              </button>
            </div>
          </article>
          {article.sections.length > 1 && (
            <nav className="toc" aria-label="On this page">
              <p>On this page</p>
              <ul>
                {article.sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} aria-current={current === s.id ? "location" : undefined} onClick={(e) => goTo(e, s.id)}>
                      {s.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {next && (
            <Link className="next" href={ROUTES.PUBLIC.BLOG_POST(next.slug)}>
              <span className="im">{next.image && <Image src={next.image} alt="" fill sizes="200px" />}</span>
              <span>
                <small>Next</small>
                <b>{guideTitle(next.slug, next.title)} →</b>
              </span>
            </Link>
          )}
        </div>
        <div className="below">
          <Foot />
        </div>
      </div>
      <Toast $on={!!toast} role="status" aria-live="polite">
        {toast}
      </Toast>
    </Root>
  );
}
