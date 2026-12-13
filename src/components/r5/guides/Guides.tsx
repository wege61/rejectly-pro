"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { ALL_FEATURED, START_WITH, TOPICS, guideTitle, type GuideListItem } from "@/components/blog/topics";
import { clamp, out } from "../kit";
import { Foot, PillText, Shell, useKit } from "../Shell";

/*
 * /blog. "I'm stuck on my resume." Pick what you're stuck on: a pencil line goes under it,
 * the short answer comes first, then the guide to start with beside the question, its picture
 * drifting a little in its frame, and the rest as a list. On a mouse the picture of the row
 * you're on stays beside the list; on tablets and phones each row carries a small one.
 * Every guide is in the page, so every guide is linked from it.
 */

const Root = styled(Shell)`
.top { padding: 18vh 0 0; }
.ask { margin: 0; font: 700 clamp(44px, 5.4vw, 84px)/.98 var(--ui); letter-spacing: -.05em; text-wrap: balance; }
.ask .ghost { color: rgba(13,14,16,.22); }
.tps { margin-top: 30px; display: flex; flex-wrap: wrap; gap: 6px 26px; font: 500 19px var(--ui); }
.tps a { position: relative; color: var(--ink-3); text-decoration: none; padding: 4px 0; }
.tps a:hover, .tps a[aria-current] { color: var(--ink); }
.ans { margin: 34px 0 0; max-width: 680px; font: 600 clamp(22px, 2.1vw, 28px)/1.3 var(--ui); letter-spacing: -.015em; animation: g-rise .5s var(--ease) both; }
.ans small { display: block; margin-bottom: 6px; font: 400 15px var(--ui); letter-spacing: 0; color: var(--ink-3); }
@keyframes g-rise { from { opacity: 0; transform: translateY(10px); } }

/* the first guide: beside the question, at the size of a picture, not a wall */
.gi { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 56px; align-items: center; }
.hero { display: block; color: inherit; text-decoration: none; animation: g-rise .55s var(--ease) both; }
.hero .fr { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 14px; background: #e8e8e4; box-shadow: 0 30px 60px -40px rgba(0,0,0,.4); }
.hero .mv { position: absolute; left: 0; top: -9%; width: 100%; height: 118%; will-change: transform; }
.hero .mv img { object-fit: cover; }
.hero .cap { margin-top: 14px; }
.hero b { display: block; font: 600 19px/1.3 var(--ui); letter-spacing: -.01em; }
.hero span { display: block; margin-top: 4px; font-size: 14px; color: var(--ink-3); }
.hero:hover b { text-decoration: underline; }

/* the rest: a list; on a mouse, the picture of the one you're on stays beside it */
.lst { padding: 12vh 0 12vh; display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 64px; align-items: start; }
.lst h2 { margin: 0 0 18px; font: 600 17px var(--ui); color: var(--ink-3); }
.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 20px; align-items: center; padding: 22px 0; border-top: 1px solid rgba(13,14,16,.1); text-decoration: none; }
.row[hidden] { display: none; }
.row b { display: block; font: 600 clamp(19px, 1.7vw, 24px)/1.25 var(--ui); letter-spacing: -.015em; transition: color .2s; text-wrap: pretty; }
.row span { display: block; margin-top: 6px; font-size: 14px; color: var(--ink-3); }
.row .th { display: none; position: relative; width: 92px; height: 68px; overflow: hidden; background: #e8e8e4; }
.row .th img { object-fit: cover; }
.lst:hover .row b { color: var(--ink-3); }
.lst .row:hover b, .lst .row.on b { color: var(--ink); }
.more { margin-top: 8px; height: 46px; padding: 0 20px; border: 0; border-radius: 999px; font: 600 15px var(--ui); color: var(--ink); background: rgba(255,255,255,.75); box-shadow: inset 0 0 0 .5px rgba(13,14,16,.14); cursor: pointer; }
.peek { position: sticky; top: 110px; }
.peek .im { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: #e8e8e4; animation: g-swap .35s var(--ease) both; }
.peek .im img { object-fit: cover; }
@keyframes g-swap { from { opacity: .3; transform: scale(.985); } }
.peek b { display: block; margin-top: 18px; font: 600 20px/1.25 var(--ui); letter-spacing: -.015em; }
.peek p { margin: 8px 0 0; color: var(--ink-2); font-size: 16px; }
.empty { color: var(--ink-3); }

@media (max-width: 999px) {
  .top { padding-top: 15vh; }
  .tps { font-size: 17px; gap: 4px 20px; }
  .gi { grid-template-columns: minmax(0, 1fr); gap: 34px; }
  .lst { grid-template-columns: minmax(0, 1fr); }
  .peek { display: none; }
  .row .th { display: block; }
}
@media (prefers-reduced-motion: reduce) { .ans, .hero, .peek .im { animation: none; } }
`;

const meta = (g: GuideListItem) => [g.category, g.minutes ? `${g.minutes} min` : null].filter(Boolean).join(", ");
const FIRST = 8;

interface Props {
  guides: GuideListItem[];
  /** The topic in the URL (?stuck=keywords). */
  stuck?: string;
  /** Set when the URL filters by category or tag (?category= / ?tag=). */
  filterLabel?: string;
}

export function Guides({ guides, stuck, filterLabel }: Props) {
  const bySlug = useMemo(() => new Map(guides.map((g) => [g.slug, { ...g, title: guideTitle(g.slug, g.title) }])), [guides]);
  const all = useMemo(() => guides.map((g) => bySlug.get(g.slug)!), [guides, bySlug]);
  const topics = useMemo(() => TOPICS.map((t) => ({ ...t, slugs: t.slugs.filter((s) => bySlug.has(s)) })).filter((t) => t.slugs.length > 1), [bySlug]);
  const [key, setKey] = useState(stuck && topics.some((t) => t.key === stuck) ? stuck : "");
  const [on, setOn] = useState(0);
  const [open, setOpen] = useState(false);
  const kitRef = useRef<import("../kit").Kit | null>(null);
  const topic = topics.find((t) => t.key === key);

  // Keep the address in step, so a topic can be linked and Back still works as expected.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (key) url.searchParams.set("stuck", key);
    else url.searchParams.delete("stuck");
    window.history.replaceState(null, "", url);
  }, [key]);

  const ref = useKit((kit, root) => {
    kitRef.current = kit;
    // the picture drifts a little inside its frame as the page moves
    kit.each((_y, vh) => {
      const hero = root.querySelector<HTMLElement>(".hero .fr"), mv = root.querySelector<HTMLElement>(".hero .mv");
      if (!hero || !mv) return;
      const r = hero.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      mv.style.transform = `translate3d(0,${clamp(-(r.top + r.height / 2 - vh / 2) * 0.08, -r.height * 0.08, r.height * 0.08)}px,0)`;
    });
    return () => {
      kitRef.current = null;
    };
  });

  // a pencil line under the one you picked, drawn each time you pick
  useEffect(() => {
    const kit = kitRef.current, root = ref.current;
    if (!kit || !root || filterLabel) return;
    const nav = root.querySelector(".tps");
    if (!nav) return;
    kit.unmark(nav);
    const a = nav.querySelector(`[data-k="${key}"]`);
    const t0 = performance.now();
    kit.mark(a, "under", { cls: "pencil", w: 2.2, off: 2, seed: topics.findIndex((t) => t.key === key) + 3, when: () => out(clamp((performance.now() - t0 - 150) / 500, 0, 1)) });
  }, [key, filterLabel, topics, ref]);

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
    <>
      <PillText k="g" b={`${guides.length} guides.`} s="Or skip the reading: see what an ATS reads in yours." />
      <Link className="btn" href={ROUTES.PUBLIC.ATS_CHECK}>
        Scan free
      </Link>
    </>
  );

  return (
    <Root current="guides" rootRef={ref} pill={pill}>
      <section className="top wrap">
        <div className="gi">
          <div>
            <h1 className="ask" aria-live="polite">
              {filterLabel ? (
                <>Guides on {filterLabel}.</>
              ) : topic ? (
                <>I’m stuck on {topic.word}.</>
              ) : (
                <>
                  I’m stuck on <span className="ghost">my resume.</span>
                </>
              )}
            </h1>
            {filterLabel ? (
              <nav className="tps" aria-label="Guides">
                <Link href={ROUTES.PUBLIC.BLOG}>All guides</Link>
              </nav>
            ) : (
              <nav className="tps" aria-label="What are you stuck on?">
                <a href={ROUTES.PUBLIC.BLOG} data-k="" aria-current={!topic ? "true" : undefined} onClick={pick("")}>
                  my resume
                </a>
                {topics.map((t) => (
                  <a key={t.key} data-k={t.key} href={`${ROUTES.PUBLIC.BLOG}?stuck=${t.key}`} aria-current={t.key === key ? "true" : undefined} onClick={pick(t.key)}>
                    {t.word}
                  </a>
                ))}
              </nav>
            )}
            {topic && (
              <p className="ans" key={topic.key}>
                <small>The short answer</small>
                {topic.ans}
              </p>
            )}
          </div>
          {top && (
            <Link className="hero" key={top.slug} href={ROUTES.PUBLIC.BLOG_POST(top.slug)}>
              <div className="fr">
                <div className="mv">{top.image && <Image src={top.image} alt={top.imageAlt || ""} fill sizes="(min-width: 1000px) 620px, 100vw" priority />}</div>
              </div>
              <div className="cap">
                <b>{topic ? `Start here: ${top.title}` : top.title}</b>
                <span>
                  {meta(top)}
                  {top.minutes ? " read" : ""}
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      <section className="lst wrap">
        {guides.length === 0 ? (
          <p className="empty">The guides didn’t load. Refresh the page in a moment.</p>
        ) : (
          <>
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
                  <div>
                    <b>{g.title}</b>
                    <span>
                      {meta(g)}
                      {g.minutes ? " read" : ""}
                    </span>
                  </div>
                  <span className="th" aria-hidden="true">
                    {g.image && <Image src={g.image} alt="" fill sizes="92px" />}
                  </span>
                </Link>
              ))}
              {!topic && !filterLabel && !open && rows.length > shown && (
                <button type="button" className="more" onClick={() => setOpen(true)}>
                  All {guides.length} guides
                </button>
              )}
            </div>
            {peek && (
              <aside className="peek" aria-hidden="true">
                <div className="im" key={peek.slug}>
                  {peek.image && <Image src={peek.image} alt="" fill sizes="440px" />}
                </div>
                <b>{peek.title}</b>
                <p>{peek.excerpt}</p>
              </aside>
            )}
          </>
        )}
      </section>
      <Foot />
    </Root>
  );
}
