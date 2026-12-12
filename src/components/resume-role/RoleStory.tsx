"use client";

import Link from "next/link";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { RoleStory as Story } from "@/lib/roleExamples/stories/types";
import type { StoryScores } from "@/lib/roleExamples/stories/score";
import { docText, runSearch, splitHits, storyDoc, type Blk } from "@/lib/roleExamples/stories/doc";
import { CIRCLE } from "@/components/public/Public";
import { Root } from "./RoleStory.styles";

/*
 * The story at the top of /resume/[role]: one fictional new grad's first draft,
 * fixed in three passes, then the application questions no resume changes.
 * Desktop: the captions scroll, the page stays beside them and changes with them.
 * Tablet and phone: each caption carries its own page.
 */

const STEPS = [
  { of: "The first draft", h: "It looks good. An ATS reads half of it.", p: "A designed template: a sidebar, skill bars and icons. Scroll, and watch the same resume get fixed in three passes." },
  { of: "Pass 1 of 3", h: "First, something it can read.", p: "Same words, one column, contact details in the page. The fixes a parser needs before anything else." },
  { of: "Pass 2 of 3", h: "Then, the words a recruiter searches for.", p: "Recruiters search the applicants an ATS has stored. Here is a search like the ones they type, run on this page." },
  { of: "Pass 3 of 3", h: "Last, something a person wants to read.", p: "What was done, how much, and what came of it. Every number here is one the person can explain in an interview." },
  { of: "Before anyone reads it", h: "What actually rejects an application.", p: "Not the resume. The application questions do: the employer picks the answers that disqualify, and the ATS applies them. Answer them truthfully; no resume changes them." },
];

const first = (s: Story) => s.name.split(" ")[0];

/* ---------------------------------------------------------------- the page */

function Text({ s, terms }: { s: string; terms?: string[] }) {
  if (!terms?.length) return <>{s}</>;
  return (
    <>
      {splitHits(s, terms).map((p, i) => (p.hit ? <mark key={i} className="rxm">{p.s}</mark> : <Fragment key={i}>{p.s}</Fragment>))}
    </>
  );
}

function Finished({ blocks, terms }: { blocks: Blk[]; terms?: string[] }) {
  const out: ReactNode[] = [];
  let list: ReactNode[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`u${out.length}`}>{list}</ul>);
    list = [];
  };
  blocks.forEach((b, i) => {
    if (b.t !== "li") flush();
    const T = (x: string) => <Text s={x} terms={terms} />;
    switch (b.t) {
      case "name": out.push(<h3 key={i}>{T(b.s)}</h3>); break;
      case "head": out.push(<div key={i} className="hl1">{T(b.s)}</div>); break;
      case "ctc": out.push(<div key={i} className="ctc"><span className={b.c ? "rxc" : undefined}>{T(b.s)}</span></div>); break;
      case "h": out.push(<h4 key={i}>{b.s}</h4>); break;
      case "p": out.push(<p key={i}><span className={b.c ? "rxc" : undefined}>{T(b.s)}</span></p>); break;
      case "row": out.push(<div key={i} className="rw"><b>{T(b.l)}</b>{b.r && <span>{T(b.r)}</span>}</div>); break;
      case "sub": out.push(<div key={i} className="sb">{T(b.s)}</div>); break;
      case "sk": out.push(<div key={i} className="sk"><b>{b.l}</b><span>{T(b.s)}</span></div>); break;
      case "li": list.push(<li key={i}>{T(b.s)}</li>); break;
    }
  });
  flush();
  return <div className="rx">{out}</div>;
}

const BARS = [88, 72, 64, 80];

function Draft({ s }: { s: Story }) {
  return (
    <div className="r0">
      <div className="sd">
        <h5>Contact me</h5>
        {s.contact.slice(0, 4).map((c) => (
          <div className="ic" key={c}><i />{c}</div>
        ))}
        <h5>Skills</h5>
        <div className="bars">
          {s.skills.img.map((x, i) => (
            <div key={x}>{x}<s style={{ ["--w" as string]: `${BARS[i % 4]}%` }} /></div>
          ))}
        </div>
        {s.extra.b.length > 0 && (<><h5>Also</h5>{s.extra.b.join(", ")}</>)}
        {s.certs.b && (<><h5>Certificates</h5>{s.certs.b}</>)}
        {s.lic && (<><h5>License</h5>{s.lic.b}</>)}
      </div>
      <div className="mn">
        <h3>{s.nameB ?? s.name} {s.sym}</h3>
        <div className="rtg">{s.head.b}</div>
        <h5>About me</h5>
        {s.sum.b}
        <h5>Experience</h5>
        {s.exp.map((e) => (
          <div key={e.org + e.t.a}>
            <b>{e.t.b}</b>, {e.org} <span className="dt">{e.d.b}</span>
            {e.k.b.length > 0 && <ul>{e.k.b.map((x) => <li key={x}>{x}</li>)}</ul>}
          </div>
        ))}
        {s.rot && (<><h5>Clinicals</h5>{s.rot.b}</>)}
        {s.proj.some((q) => q.t.b) && (
          <>
            <h5>Projects</h5>
            {s.proj.filter((q) => q.t.b).map((q) => (
              <div key={q.t.b}><b>{q.t.b}</b>{q.k.b.length > 0 && <ul>{q.k.b.map((x) => <li key={x}>{x}</li>)}</ul>}</div>
            ))}
          </>
        )}
        <h5>Education</h5>
        {s.edu.map((e) => (
          <div key={e.org}><b>{e.org}</b><br />{[e.deg.b, e.d.b].filter(Boolean).join(", ")}</div>
        ))}
      </div>
    </div>
  );
}

/*
 * One letter-size page, scaled to its column (and, beside the captions, to the
 * screen's height). The type steps down a little if the page runs long, as it
 * would on paper; past that, the page grows rather than cut anything off.
 */
function Sheet({ s, k, g, was, terms, onOpen, fitHeight }: { s: Story; k: number; g: number; was?: number; terms?: string[]; onOpen?: () => void; fitHeight?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const pg = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [vh, setVh] = useState(900);
  const [fs, setFs] = useState(10.6);
  const [pageH, setPageH] = useState(828);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      setWidth(el.clientWidth);
      setVh(window.innerHeight);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useLayoutEffect(() => {
    setFs(10.6);
    setPageH(828);
  }, [k, s]);
  useLayoutEffect(() => {
    const el = pg.current?.firstElementChild as HTMLElement | null;
    if (!el || k === 0) return;
    const h = el.scrollHeight;
    if (h > 828 && fs > 9.8) setFs((f) => Math.round((f - 0.2) * 10) / 10);
    else setPageH(Math.max(828, h));
  }, [fs, k, s]);

  const scale = Math.min(width / 640, fitHeight ? (vh - 110) / pageH : Infinity);
  const blocks = k === 0 ? null : storyDoc(s, Math.min(k, 3) as 1 | 2 | 3);
  return (
    <div className="rs-sheet">
      <div className="rpgw" ref={wrap} style={{ height: pageH * scale }} onClick={onOpen} role={onOpen ? "button" : undefined} tabIndex={onOpen ? 0 : undefined} aria-label={onOpen ? "Read the page full size" : undefined}>
        <div className={`rpg ${terms ? "srch" : ""}`} ref={pg} key={k} style={{ transform: `scale(${scale})`, height: pageH, ["--fs" as string]: `${fs}px` }}>
          {blocks ? <Finished blocks={blocks} terms={terms} /> : <Draft s={s} />}
        </div>
      </div>
      {was !== undefined && was !== g && <span className="was" aria-hidden="true">{was}</span>}
      <span className="rs-grade" aria-label={`${g} of 100`}>
        <span className={`gr ${g >= 80 ? "ok" : ""}`}>
          <svg viewBox="0 0 92 74" aria-hidden="true"><path pathLength={1} d={CIRCLE} /></svg>
          <b>{g}</b>
        </span>
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- the captions */

const FIX: Record<string, string> = {
  single_column: "cols",
  no_pipes: "cols",
  contact_in_body: "contact",
  has_email: "contact",
  has_phone: "contact",
  has_linkedin: "contact",
  no_special_chars: "sym",
  no_creative_dividers: "sym",
  standard_bullets: "sym",
  has_skills_listed: "skills",
  consistent_dates: "dates",
  quantified_achievements: "numbers",
  word_count: "length",
  white_space: "breaks",
  bullet_structure: "bullets",
  has_experience: "headings",
  has_education: "headings",
  has_skills: "headings",
  has_summary: "headings",
};

interface Item { key: string; title: string; body: ReactNode; was?: string; pts?: number }

function fixes(s: Story, k: number, fixed: { id: string; points: number }[]): Item[] {
  const e = s.exp[0];
  let items: Item[] = [];
  if (k === 1) {
    items = [
      { key: "cols", title: "Two columns become one", body: "The sidebar no longer runs into the main column." },
      { key: "contact", title: "Contact moves into the page", body: "Phone, email and LinkedIn as plain text, not in a colored panel." },
      { key: "skills", title: "The skill bars become words", body: `${s.skills.b}.` },
      { key: "sym", title: "No symbol after the name", body: `${s.sym} comes out as noise.` },
    ];
  } else if (k === 2) {
    items = [
      { key: "head", title: "A headline that is a job title", was: s.head.b, body: s.head.a },
      { key: "title", title: "The title the job really had", was: e.t.b, body: e.t.a },
      { key: "dates", title: "Dates in one format", was: e.d.b || "No dates", body: e.d.a },
      s.lic
        ? { key: "skills", title: "Licenses spelled out", body: `${s.lic.a.map((l) => l[0].split(",")[0]).join(", ")}.` }
        : { key: "skills", title: "Skills by name, grouped", body: `${s.skills.a.map((x) => x[0]).join(", ")}, each with the names posts use.` },
    ];
  } else if (k === 3) {
    items = [
      { key: "numbers", title: "What was done, not the duties", was: e.k.b[0], body: e.k.a[0] },
      { key: "length", title: "A summary that says what’s wanted", body: "The degree, the experience that fits, and the role." },
    ];
    if (s.rot) items.push({ key: "rot", title: "The preceptorship, with what was done", body: s.rot.a[0][3] });
    else if (s.proj.length) items.push({ key: "proj", title: "A project framed like work", body: "The question, the data, the answer." });
    if (s.extra.b.length) items.push({ key: "extra", title: "A line with nothing under it, gone", body: `“${s.extra.b[0]}” said nothing.` });
  }
  // Points go to the change that earned them; a fixed check with no change of its own gets one.
  const left = [...fixed];
  for (const it of items) {
    const mine = left.filter((c) => FIX[c.id] === it.key);
    if (mine.length) it.pts = mine.reduce((n, c) => n + c.points, 0);
    for (const c of mine) left.splice(left.indexOf(c), 1);
  }
  const other: Record<string, string> = { length: "A full page", bullets: "Bullets of a line or two", breaks: "Space between sections", headings: "Headings it knows", numbers: "Numbers you can back up", dates: "Dates in one format", skills: "Skills by name", cols: "One column", contact: "Contact in the page", sym: "No symbols" };
  const BODY: Record<string, string> = {
    length: "Enough on the page to read: 150 words or more.",
    sym: "Symbols like ✓ and ★ come out as noise. Plain words don’t.",
    dates: "One format, month and year, everywhere.",
    skills: "Each skill by the name a post uses.",
    bullets: "Each bullet a line or two.",
    headings: "Summary, Experience, Education, Skills.",
    numbers: "Numbers the person can back up.",
  };
  const extra = new Map<string, number>();
  for (const c of left) extra.set(FIX[c.id] ?? "length", (extra.get(FIX[c.id] ?? "length") ?? 0) + c.points);
  for (const [key, pts] of extra) {
    const it = items.find((x) => x.key === key);
    if (it) it.pts = (it.pts ?? 0) + pts;
    else items.push({ key, title: other[key] ?? "Another check passes", body: BODY[key] ?? "", pts });
  }
  return items;
}

function SearchBox({ s }: { s: Story }) {
  const before = runSearch(s.search.g, docText(storyDoc(s, 1)));
  const now = runSearch(s.search.g, docText(storyDoc(s, 2)));
  const n0 = before.filter((g) => g.some(Boolean)).length;
  const n1 = now.filter((g) => g.some(Boolean)).length;
  const all = s.search.g.length;
  return (
    <div className="qx">
      <small>{s.search.who} might type:</small>
      <div className="qbox">
        {s.search.g.map((g, gi) => (
          <Fragment key={gi}>
            {gi > 0 && <span className="op"> AND </span>}
            <span className={`gp ${now[gi].some(Boolean) ? "" : "no"}`}>
              {g.length > 1 && "("}
              {g.map((t, ti) => (
                <Fragment key={t}>
                  {ti > 0 && <span className="op"> OR </span>}
                  <span className={`tm ${now[gi][ti] ? "y" : ""}`}>{t.includes(" ") ? `“${t}”` : t}</span>
                </Fragment>
              ))}
              {g.length > 1 && ")"}
            </span>
          </Fragment>
        ))}
      </div>
      <p className={`qres ${n1 === all ? "ok" : "no"}`}>
        Before this pass: {n0} of {all} groups{n0 < all ? `, so ${first(s)} wasn’t in the results at all` : ""}. <b>Now: {n1} of {all}. {n1 === all ? "In the results." : "Still missing."}</b>
      </p>
      {s.stat && <p className="qsrc">{s.stat}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- the story */

export function RoleStory({ slug, story: s, scores, menu, onStep }: { slug: string; story: Story; scores: StoryScores; menu: { slug: string; label: string }[]; onStep?: (k: number) => void }) {
  const [k, setK] = useState(0);
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState<number | null>(null);
  const caps = useRef<(HTMLDivElement | null)[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const terms = s.search.g.flat();
  const G = scores.g;
  const grade = (i: number) => G[Math.min(i, 3)];

  // The caption in the upper half of the screen is the current step.
  useEffect(() => {
    const sync = () => {
      const line = window.innerHeight * 0.5;
      let i = 0;
      caps.current.forEach((el, n) => {
        if (el && el.getBoundingClientRect().top < line) i = n;
      });
      setK(i);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);
  useEffect(() => onStep?.(k), [k, onStep]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const sheet = (i: number, opener?: boolean, fitHeight?: boolean) => (
    <Sheet fitHeight={fitHeight} s={s} k={i} g={grade(i)} was={i >= 1 && i <= 3 ? grade(i - 1) : undefined} terms={i === 2 ? terms : undefined} onOpen={opener ? () => setFull(i) : undefined} />
  );

  return (
    <Root>
      <div className="rs">
        <div className="rs-l">
          <header className="rs-top">
            <h1>
              A first resume {s.prep}{" "}
              <span className="rs-role">
                <button ref={btn} type="button" className="rolebtn" aria-expanded={open} aria-controls="rs-menu" onClick={() => setOpen((o) => !o)}>
                  {s.role}
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
                {open && (
                  <div id="rs-menu" className="rmenu" ref={menuRef}>
                    {menu.map((m) => (
                      <Link key={m.slug} href={`/resume/${m.slug}`} aria-current={m.slug === slug ? "page" : undefined} onClick={() => setOpen(false)}>
                        {m.label}
                      </Link>
                    ))}
                  </div>
                )}
              </span>
            </h1>
            <p className="lede">{s.lede} An example person, not a real one.</p>
          </header>
          {STEPS.map((st, i) => (
            <div key={i} className={`cap ${i === k ? "on" : ""}`} ref={(el) => { caps.current[i] = el; }}>
              <p className="of">{st.of}</p>
              <h2>{st.h}</h2>
              <p className="cp">{i === 2 && G[2] === G[1] ? `${st.p} The score doesn’t move here. Being found does.` : st.p}</p>
              {i === 2 && <SearchBox s={s} />}
              {i === 4 && (
                <ul className="kq" aria-label="Application questions">
                  {s.knock.map(([q, a]) => (
                    <li key={q}>{q}<span>{a}</span></li>
                  ))}
                </ul>
              )}
              {i >= 1 && i <= 3 && (
                <ul className="fx">
                  {fixes(s, i, scores.fixed[i] ?? []).map((it) => (
                    <li key={it.key}>
                      <em>{it.pts ? `+${it.pts}` : ""}</em>
                      <span>
                        <b>{it.title}</b>
                        {it.was && <span className="bf">{it.was}</span>}
                        {it.body}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="rs-inline">
                {sheet(i, true)}
                <p className="tapr">Tap the page to read it full size.</p>
              </div>
            </div>
          ))}
        </div>
        <div className="rs-r">
          <div className="rs-stick">{sheet(k, false, true)}</div>
        </div>
      </div>
      {full !== null && (
        <div className="rs-full" role="dialog" aria-label={`${first(s)}’s resume, full size`} onClick={() => setFull(null)}>
          <div className="rs-fullpg">
            {full === 0 ? <Draft s={s} /> : <Finished blocks={storyDoc(s, Math.min(full, 3) as 1 | 2 | 3)} terms={full === 2 ? terms : undefined} />}
          </div>
          <button type="button" className="rs-close" onClick={() => setFull(null)}>Close</button>
        </div>
      )}
    </Root>
  );
}

export default RoleStory;
