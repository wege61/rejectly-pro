"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { PublicFoot, PublicShell } from "@/components/public/Public";
import { ALL_FEATURED, START_WITH, TOPICS, guideTitle, type GuideListItem } from "./topics";

/*
 * /blog. "I'm stuck on my resume." Pick what you're stuck on: the short answer
 * first, then the guide to start with, large, with its own picture, and the
 * rest as a plain list. On desktop the picture of the row you're on sits
 * beside the list; on tablets and phones each row carries a small one.
 * Every guide is in the page, so every guide is linked from it.
 */

const Root = styled.div`
  padding: calc(112px + env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) 40px max(20px, env(safe-area-inset-left, 0px));
  @media (max-width: 560px) { padding-top: calc(92px + env(safe-area-inset-top, 0px)); }

  .in { max-width: 1240px; margin: 0 auto; }
  .cv { display: block; position: relative; aspect-ratio: 1200 / 630; overflow: hidden; border-radius: 18px; background: #e8e8e4; }
  .cv img { object-fit: cover; }

  .gi { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr); gap: 56px; align-items: center; min-height: 470px; }
  h1 { margin: 0; font: 700 76px/1.02 var(--ui); letter-spacing: -0.045em; color: var(--ink); text-wrap: balance; }
  h1 .ghost { color: rgba(13, 14, 16, 0.24); }
  .sugs { margin-top: 22px; display: flex; flex-wrap: wrap; gap: 2px 24px; font: 500 20px/1.55 var(--ui); letter-spacing: -0.01em; }
  .sugs a { color: var(--ink-3); text-decoration: none; text-underline-offset: 6px; }
  .sugs a:hover, .sugs a[aria-current] { color: var(--ink); text-decoration: underline; text-decoration-thickness: 2px; }
  .sugs a:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: 4px; }
  .short { margin: 30px 0 0; max-width: 520px; font: 600 25px/1.32 var(--ui); letter-spacing: -0.02em; color: var(--ink); animation: g-rise 0.5s var(--ease) both; }
  .short small { display: block; margin-bottom: 8px; font: 500 15px var(--ui); letter-spacing: 0; color: var(--ink-3); }

  .hero { display: block; color: inherit; text-decoration: none; animation: g-rise 0.55s var(--ease) both; }
  .hero .cv { box-shadow: 0 30px 60px -40px rgba(0, 0, 0, 0.35); }
  .hero .cv img { transition: transform 0.9s cubic-bezier(0.25, 1, 0.5, 1); }
  .hero:hover .cv img { transform: scale(1.02); }
  .cap { display: block; margin-top: 14px; }
  .cap b { display: block; font: 600 17px/1.35 var(--ui); letter-spacing: -0.01em; color: var(--ink); }
  .cap p { margin: 6px 0 0; font-size: 15px; line-height: 1.5; color: var(--ink-3); }
  .cap span { display: block; margin-top: 8px; font-size: 14px; color: var(--ink-3); }
  .hero:focus-visible { outline: 2px solid var(--ink); outline-offset: 6px; border-radius: 18px; }
  @keyframes g-rise { from { opacity: 0; transform: translateY(10px); } }

  .gl { margin-top: 72px; display: grid; grid-template-columns: minmax(0, 1fr) 470px; gap: 64px; align-items: start; }
  .gl h2 { margin: 0 0 4px; font: 600 15px var(--ui); color: var(--ink-3); }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 20px; padding: 22px 0; border-top: 1px solid rgba(13, 14, 16, 0.1); color: inherit; text-decoration: none; }
  .row[hidden] { display: none; }
  .row b { font: 600 21px/1.32 var(--ui); letter-spacing: -0.015em; color: var(--ink); text-wrap: pretty; }
  .row span { grid-column: 1; font-size: 15px; color: var(--ink-3); }
  .row .th { display: none; }
  .row i { grid-row: 1 / span 2; grid-column: 2; align-self: center; font-style: normal; font-size: 22px; color: transparent; transition: transform 0.2s var(--ease), color 0.2s; }
  .row.on i, .row:focus-visible i { color: var(--ink); transform: translateX(4px); }
  .row:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; border-radius: 4px; }
  .more { margin-top: 8px; height: 46px; padding: 0 20px; border: 0; border-radius: 999px; font: 600 15px var(--ui); color: var(--ink); background: rgba(255, 255, 255, 0.75); box-shadow: inset 0 0 0 0.5px rgba(13, 14, 16, 0.14); cursor: pointer; }
  .peek { position: sticky; top: 110px; }
  .peek .cv { animation: g-swap 0.35s var(--ease) both; }
  @keyframes g-swap { from { opacity: 0.3; transform: scale(0.985); } }
  @media (prefers-reduced-motion: reduce) { .short, .hero, .peek .cv { animation: none; } }

  @media (max-width: 999px) {
    .gi { grid-template-columns: minmax(0, 1fr); gap: 28px; min-height: 0; }
    h1 { font-size: 56px; }
    .gl { grid-template-columns: minmax(0, 1fr); margin-top: 48px; }
    .peek { display: none; }
    .row { grid-template-columns: minmax(0, 1fr) 150px; align-items: center; }
    .row i { display: none; }
    .row .th { display: block; grid-row: 1 / span 2; grid-column: 2; }
    .row .th .cv { border-radius: 8px; }
  }
  @media (max-width: 560px) {
    h1 { font-size: 42px; }
    .sugs { font-size: 18px; gap: 2px 18px; }
    .short { font-size: 21px; }
    .row { grid-template-columns: minmax(0, 1fr) 104px; gap: 4px 14px; padding: 18px 0; }
    .row b { font-size: 17px; }
  }
`;

const meta = (g: GuideListItem) => [g.category, g.minutes ? `${g.minutes} min` : null].filter(Boolean).join(" – ");

function Cover({ g, sizes, priority }: { g: GuideListItem; sizes: string; priority?: boolean }) {
  return <span className="cv">{g.image && <Image src={g.image} alt={g.imageAlt || ""} fill sizes={sizes} priority={priority} />}</span>;
}

const FIRST = 8;

interface Props {
  guides: GuideListItem[];
  /** The topic in the URL (?stuck=keywords). */
  stuck?: string;
  /** Set when the URL filters by category or tag (?category= / ?tag=). */
  filterLabel?: string;
}

export function GuidesIndex({ guides, stuck, filterLabel }: Props) {
  const bySlug = useMemo(() => new Map(guides.map((g) => [g.slug, { ...g, title: guideTitle(g.slug, g.title) }])), [guides]);
  const all = useMemo(() => guides.map((g) => bySlug.get(g.slug)!), [guides, bySlug]);
  const topics = useMemo(
    () => TOPICS.map((t) => ({ ...t, slugs: t.slugs.filter((s) => bySlug.has(s)) })).filter((t) => t.slugs.length > 1),
    [bySlug]
  );
  const [key, setKey] = useState(stuck && topics.some((t) => t.key === stuck) ? stuck : "");
  const [on, setOn] = useState(0);
  const [open, setOpen] = useState(false);
  const topic = topics.find((t) => t.key === key);

  // Keep the address in step, so a topic can be linked and Back still works as expected.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (key) url.searchParams.set("stuck", key);
    else url.searchParams.delete("stuck");
    window.history.replaceState(null, "", url);
  }, [key]);

  const pick = (k: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setKey(k);
    setOn(0);
    setOpen(false);
  };

  let top: GuideListItem | undefined;
  let rows: GuideListItem[];
  if (filterLabel) {
    [top, ...rows] = all;
  } else if (topic) {
    top = bySlug.get(topic.slugs[0]);
    rows = topic.slugs.slice(1).map((s) => bySlug.get(s)!);
  } else {
    top = bySlug.get(ALL_FEATURED) ?? all[0];
    const first = START_WITH.filter((s) => bySlug.has(s)).map((s) => bySlug.get(s)!);
    rows = [...first, ...all.filter((g) => g !== top && !first.includes(g))];
  }
  const shown = topic || filterLabel || open ? rows.length : Math.min(FIRST - 1, rows.length);
  // Rows a topic doesn't use stay in the page, hidden, so every guide is linked.
  const rest = topic ? all.filter((g) => g !== top && !rows.includes(g)) : [];
  const peek = rows[Math.min(on, rows.length - 1)];

  const pill = (
    <div className="pb-pane">
      <span className="pb-tx">
        <b>{guides.length} guides.</b>
        <small>Or skip the reading: see what an ATS reads in yours.</small>
      </span>
      <Link className="pb-btn" href={ROUTES.PUBLIC.ATS_CHECK}>Scan free</Link>
    </div>
  );

  return (
    <PublicShell current="guides" pill={pill}>
      <Root>
        <div className="in">
          <div className="gi">
            <div>
              <h1 aria-live="polite">
                {filterLabel ? (
                  <>Guides on {filterLabel}.</>
                ) : topic ? (
                  <>I’m stuck on {topic.word}.</>
                ) : (
                  <>I’m stuck on <span className="ghost">my resume.</span></>
                )}
              </h1>
              {filterLabel ? (
                <nav className="sugs" aria-label="Guides"><Link href={ROUTES.PUBLIC.BLOG}>All guides</Link></nav>
              ) : (
                <nav className="sugs" aria-label="What are you stuck on?">
                  <a href={ROUTES.PUBLIC.BLOG} aria-current={!topic ? "true" : undefined} onClick={pick("")}>my resume</a>
                  {topics.map((t) => (
                    <a key={t.key} href={`${ROUTES.PUBLIC.BLOG}?stuck=${t.key}`} aria-current={t.key === key ? "true" : undefined} onClick={pick(t.key)}>
                      {t.word}
                    </a>
                  ))}
                </nav>
              )}
              {topic && (
                <p className="short" key={topic.key}>
                  <small>The short answer</small>
                  {topic.ans}
                </p>
              )}
            </div>
            {top && (
              <Link className="hero" key={top.slug} href={ROUTES.PUBLIC.BLOG_POST(top.slug)}>
                <Cover g={top} sizes="(min-width: 1000px) 620px, 100vw" priority />
                <span className="cap">
                  <b>{topic ? `Start here: ${top.title}` : top.title}</b>
                  <span>{meta(top)}{top.minutes ? " read" : ""}</span>
                </span>
              </Link>
            )}
          </div>

          {guides.length === 0 ? (
            <p className="cap">The guides didn’t load. Refresh the page in a moment.</p>
          ) : (
            <div className="gl">
              <div>
                <h2>{topic ? `${rows.length === 1 ? "One more" : "More"} on ${topic.word}` : filterLabel ? "More guides" : "Or start with these"}</h2>
                {[...rows, ...rest].map((g, i) => (
                  <Link
                    key={g.slug}
                    className={`row ${i === on ? "on" : ""}`}
                    href={ROUTES.PUBLIC.BLOG_POST(g.slug)}
                    hidden={i >= shown}
                    onMouseEnter={() => setOn(i)}
                    onFocus={() => setOn(i)}
                  >
                    <b>{g.title}</b>
                    <span>{meta(g)}</span>
                    <i aria-hidden="true">→</i>
                    <span className="th" aria-hidden="true"><Cover g={g} sizes="150px" /></span>
                  </Link>
                ))}
                {!topic && !filterLabel && !open && rows.length > shown && (
                  <button type="button" className="more" onClick={() => setOpen(true)}>All {guides.length} guides</button>
                )}
              </div>
              {peek && (
                <aside className="peek" aria-hidden="true">
                  <Cover key={peek.slug} g={peek} sizes="470px" />
                  <div className="cap">
                    <b>{peek.title}</b>
                    <p>{peek.excerpt}</p>
                    <span>{meta(peek)}{peek.minutes ? " read" : ""}</span>
                  </div>
                </aside>
              )}
            </div>
          )}
        </div>
      </Root>
      <div style={{ padding: "48px 20px 140px" }}>
        <PublicFoot />
      </div>
    </PublicShell>
  );
}

export default GuidesIndex;
