"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { PublicFoot, PublicShell, useScanFile } from "@/components/public/Public";

/*
 * /how-it-works: every check we run, drawn on one resume as numbered pencil marks, with the
 * points each is worth. Hover a check and its place on the page lights up, and the other way
 * round. Then matching (everything shown is a quote, checked at both ends) and who does what.
 * The groups, checks and points come from the scorer itself (see the page), so they can't drift.
 */

export interface CheckGroup {
  key: string;
  points: number;
  checks: { id: string; name: string; points: number }[];
}

const GROUP_TITLE: Record<string, string> = {
  format: "Format and parsing",
  structure: "Sections",
  keywords: "Content",
  readability: "Readability",
};

/* How each check reads here, and where it sits on Maya's page ("page" = the whole page). */
const CHECK: Record<string, { label: string; hint?: string; zone: string }> = {
  single_column: { label: "One column", hint: "Read top to bottom, in order.", zone: "page" },
  no_pipes: { label: "No table pipes", hint: "A | between contact details is fine.", zone: "z-ct" },
  contact_in_body: { label: "Contact details in the body", hint: "Many ATS skip headers and footers.", zone: "z-ct" },
  standard_bullets: { label: "Plain bullets", hint: "-, * or •.", zone: "z-b1" },
  no_special_chars: { label: "No emoji or symbols", zone: "z-b2" },
  no_creative_dividers: { label: "Plain section lines", hint: "No ═══ or ★★★.", zone: "z-h1" },
  has_experience: { label: "An Experience or Projects heading", zone: "z-hx" },
  has_education: { label: "An Education heading", zone: "z-he" },
  has_skills: { label: "A Skills heading", zone: "z-hs" },
  has_email: { label: "An email", zone: "z-em" },
  has_phone: { label: "A phone number", zone: "z-ph" },
  has_linkedin: { label: "A LinkedIn link", zone: "z-li" },
  has_summary: { label: "A summary", zone: "z-hsum" },
  quantified_achievements: { label: "Numbers you can back up", hint: "12,000 records, a team of 8.", zone: "z-num" },
  consistent_dates: { label: "One date format", hint: "June 2026 everywhere, not 06/26.", zone: "z-dt" },
  has_skills_listed: { label: "Skills listed one by one", hint: "Not hidden in sentences.", zone: "z-sk" },
  word_count: { label: "A sensible length", zone: "page2" },
  white_space: { label: "Space between sections", zone: "z-gap" },
  bullet_structure: { label: "Bullets that end", hint: "Under two lines each.", zone: "z-b1" },
};

interface Mark {
  n: number;
  x: number;
  y: number;
}
interface Box {
  n: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const NARROW = "(max-width: 999px)";

export function How({ groups }: { groups: CheckGroup[] }) {
  const scan = useScanFile();
  const [on, setOn] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [zones, setZones] = useState<Box[]>([]);
  const [brackets, setBrackets] = useState<Box[]>([]);
  const [mthreads, setMthreads] = useState<{ d: string; red: boolean }[]>([]);
  const sheet = useRef<HTMLElement>(null);
  const match = useRef<HTMLDivElement>(null);

  // number the checks in order, as the list shows them
  let k = 0;
  const numbered = groups.map((g) => ({ ...g, checks: g.checks.map((c) => ({ ...c, n: ++k, ...(CHECK[c.id] ?? { label: c.name, zone: "page" }) })) }));
  const all = numbered.flatMap((g) => g.checks);

  // Pencil marks in the page's right margin, beside the line each check looks at.
  const place = useCallback(() => {
    const mk = sheet.current;
    if (!mk) return;
    const narrow = window.matchMedia(NARROW).matches;
    const box = mk.getBoundingClientRect();
    const W = mk.offsetWidth;
    const H = mk.offsetHeight;
    const rel = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height };
    };
    const ms: Mark[] = [];
    const zs: Box[] = [];
    const bs: Box[] = [];
    const taken: [number, number][] = [];
    const free = (x: number, y: number) => !taken.some(([a, b]) => Math.abs(a - x) < 23 && Math.abs(b - y) < 23);
    for (const c of all) {
      if (c.zone === "page" || c.zone === "page2") {
        const first = c.zone === "page";
        bs.push({ n: c.n, x: first ? 18 : 30, y: 60, w: 10, h: H - 120 });
        ms.push({ n: c.n, x: first ? 7 : 19, y: first ? H / 2 - 11 : H / 2 + 20 });
        continue;
      }
      const el = mk.querySelector(`[data-z="${c.zone}"]`);
      if (!el) continue;
      const r = rel(el);
      zs.push({ n: c.n, x: r.x - 3, y: r.y - 2, w: r.w + 6, h: r.h + 4 });
      let x = narrow ? W - 28 : W - 44;
      let y = r.y + Math.min(r.h, 22) / 2 - 11;
      if (c.zone === "z-h1") {
        const sum = mk.querySelector('[data-z="z-hsum"]');
        if (sum) y = rel(sum).y - 1;
      }
      for (let guard = 0; !free(x, y) && guard < 12; guard++) {
        if (narrow) {
          if (x === W - 28) x = W - 52;
          else {
            x = W - 28;
            y += 24;
          }
        } else x += 25;
      }
      taken.push([x, y]);
      ms.push({ n: c.n, x, y });
    }
    setMarks(ms);
    setZones(zs);
    setBrackets(bs);

    // threads from each quoted ask in the posting to the line that answers it
    const M = match.current;
    if (!M || narrow) {
      setMthreads([]);
      return;
    }
    const mb = M.getBoundingClientRect();
    const out: { d: string; red: boolean }[] = [];
    for (const [a, b, red] of [
      ["p1", "r1", false],
      ["p2", "r2", false],
      ["p3", "r3", true],
    ] as const) {
      const A = M.querySelector(`[data-m="${a}"]`)?.getBoundingClientRect();
      const B = M.querySelector(`[data-m="${b}"]`)?.getBoundingClientRect();
      if (!A || !B) continue;
      const x1 = A.right - mb.left + 6;
      const y1 = A.top - mb.top + 11;
      const x2 = B.left - mb.left - 8;
      const y2 = B.top - mb.top + 11;
      const kx = (x2 - x1) * 0.5;
      out.push({ d: `M${x1} ${y1} C${x1 + kx} ${y1}, ${x2 - kx} ${y2}, ${x2} ${y2}`, red });
    }
    setMthreads(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the checks are fixed for the page's life
  }, []);

  useEffect(() => {
    place();
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    };
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(place).catch(() => {});
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [place]);

  const pill = (
    <div className="pb-pane">
      <span className="pb-tx">
        <b>See your own marks.</b>
        <small>19 checks on your resume. Free, no account.</small>
      </span>
      <button className="pb-btn" type="button" onClick={scan.pick}>
        Scan free
      </button>
    </div>
  );

  const focus = (n: number) => () => setOn(n);
  const blur = () => setOn(0);

  return (
    <PublicShell current="how" pill={pill} onDrop={scan.drop}>
      {scan.field}
      <Root>
        <div className="hw-pg">
          <header className="hw-hero">
            <span className="pb-k">How it works</span>
            <h1>
              Nineteen checks, one page, no <em className="hl">secrets.</em>
            </h1>
            <p>
              An applicant tracking system turns your resume into text before a person sees it. <b>Here is every check we run on that text,</b>{" "}
              drawn on a resume, with the points each one is worth.
            </p>
          </header>

          <div className="hw-marked">
            <div className="hw-list">
              {numbered.map((g) => (
                <section key={g.key} className="hw-grp" aria-labelledby={`hw-${g.key}`}>
                  <h2 id={`hw-${g.key}`}>
                    {GROUP_TITLE[g.key] ?? g.key}
                    <span>{g.points} pts</span>
                  </h2>
                  <ul>
                    {g.checks.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          className={`ck ${on === c.n ? "on" : ""}`}
                          aria-pressed={on === c.n}
                          onMouseEnter={focus(c.n)}
                          onMouseLeave={blur}
                          onFocus={focus(c.n)}
                          onBlur={blur}
                          onClick={() => setOn((o) => (o === c.n ? 0 : c.n))}
                        >
                          <i aria-hidden="true">{c.n}</i>
                          <span>
                            {c.label}
                            {c.hint && <small>{c.hint}</small>}
                          </span>
                          <span className="p">
                            {c.points}
                            <span className="sr"> points</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="hw-sheetw">
              <article className={`sheet hw-mk ${on ? "dim" : ""}`} ref={sheet} aria-label="A sample resume with each check marked">
                <h3>Maya Chen</h3>
                <div className="ct">
                  <span data-z="z-ct">
                    <span data-z="z-em">maya.chen@mail.com</span> • <span data-z="z-ph">(555) 014-2290</span> • Lakeside, CA •{" "}
                    <span data-z="z-li">linkedin.com/in/mayachen</span>
                  </span>
                </div>
                <h4 data-z="z-hsum">Summary</h4>
                <p>
                  Economics graduate who builds weekly sales reports in Tableau and cleaned <span data-z="z-num">12,000</span> CRM records.
                </p>
                <h4 data-z="z-hx">Experience</h4>
                <div className="row">
                  Data Analyst Intern <span data-z="z-dt">June 2026 – August 2026</span>
                </div>
                <div className="sub">Halden Analytics · Lakeside, CA</div>
                <ul>
                  <li data-z="z-b1">Helped build weekly sales reports in Tableau for a team of 8</li>
                  <li data-z="z-b2">Handled data entry for 12,000 CRM records and flagged duplicates</li>
                </ul>
                <div className="row">
                  Marketing Society Volunteer <span>September 2024 – May 2026</span>
                </div>
                <div className="sub">Lakeside University</div>
                <ul>
                  <li>Ran the society&apos;s social media accounts and posting calendar</li>
                </ul>
                <h4 data-z="z-he">Education</h4>
                <div className="row">
                  B.S. Economics <span>May 2026</span>
                </div>
                <div className="sub">Lakeside University</div>
                <div data-z="z-gap" style={{ height: 2 }} />
                <h4 data-z="z-hs">Skills</h4>
                <p data-z="z-sk">SQL • Python • Tableau • Excel</p>

                {zones.map((z) => (
                  <div key={`z${z.n}`} className={`zone ${on === z.n ? "on" : ""}`} style={{ left: z.x, top: z.y, width: z.w, height: z.h }} aria-hidden="true" />
                ))}
                {brackets.map((b) => (
                  <div key={`b${b.n}`} className={`br ${on === b.n ? "on" : ""}`} style={{ left: b.x, top: b.y, height: b.h }} aria-hidden="true" />
                ))}
                {marks.map((m) => (
                  <span
                    key={`m${m.n}`}
                    className={`m ${on === m.n ? "on" : ""}`}
                    style={{ left: m.x, top: m.y }}
                    aria-hidden="true"
                    onMouseEnter={focus(m.n)}
                    onMouseLeave={blur}
                  >
                    {m.n}
                  </span>
                ))}
              </article>
            </div>
          </div>

          <section className="hw-match" ref={match} aria-labelledby="hw-match">
            <div className="hd2">
              <span className="pb-k">Matching</span>
              <h2 id="hw-match">
                Everything we show you is a <em className="hl">quote.</em>
              </h2>
              <p>
                An AI reads the posting and your resume. Before anything reaches you, code checks both ends: the ask is in the posting, word
                for word, and the answer is a line on your resume. If either is missing, we don&apos;t show it as found.
              </p>
            </div>
            <div className="doc post">
              <span className="lb">The posting · Brightline Health</span>
              <ul>
                <li data-m="p1">
                  <span className="q">Own weekly dashboards in Tableau</span> and Looker for the care team
                </li>
                <li data-m="p2">
                  <span className="q">Write SQL</span> against our claims warehouse
                </li>
                <li data-m="p3">Clear reporting for non-technical teams</li>
                <li>Comfort with Excel; healthcare data is a plus</li>
              </ul>
              <span className="vf">found in the posting, word for word</span>
            </div>
            <div className="doc">
              <span className="vf no top">your summary is you describing yourself: not proof</span>
              <span className="lb">Your resume · Maya Chen</span>
              <p className="sumline" data-m="r3">
                <s>Explains numbers clearly to people who don&apos;t live in spreadsheets.</s> <span className="tag-s">(summary)</span>
              </p>
              <ul>
                <li data-m="r1">
                  Helped build <span className="q">weekly sales reports in Tableau</span> for a team of 8
                </li>
                <li>Handled data entry for 12,000 CRM records</li>
              </ul>
              <p data-m="r2" className="sk">
                Skills: <span className="q">SQL</span> • Python • Tableau • Excel
              </p>
              <span className="vf">found on your resume, line for line</span>
            </div>
            <svg className="threads hw-th" aria-hidden="true">
              {mthreads.map((t, i) => (
                <path key={i} className={t.red ? "r" : ""} d={t.d} />
              ))}
            </svg>
            <div className="rules3">
              <div>
                <b>The posting&apos;s own words.</b>When a posting is a list, we take its items as they are. We don&apos;t summarize what they want.
              </div>
              <div>
                <b>Your own lines.</b>An answer is a line you wrote, highlighted where it matches. Nothing is paraphrased.
              </div>
              <div>
                <b>Gaps stay gaps.</b>If nothing answers an ask, it&apos;s marked in red. A letter names it as something you&apos;d learn, never as
                something you did.
              </div>
            </div>
          </section>

          <section className="hw-ai" aria-labelledby="hw-ai">
            <span className="pb-k">Who does what</span>
            <h2 id="hw-ai">Code where it can be. AI where it helps. You decide.</h2>
            <p>Rejectly uses an AI model for reading and writing. Resumes you upload are sent to that model to do it.</p>
            <table>
              <thead>
                <tr>
                  <th>Step</th>
                  <th>Done by</th>
                  <th>What that means</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>The scan</td>
                  <td>
                    <span className="tag code">CODE</span>
                  </td>
                  <td>19 rules. The same file gets the same answers every time. Free.</td>
                </tr>
                <tr>
                  <td>Matching</td>
                  <td>
                    <span className="tag aiq">AI</span> <span className="tag code">CODE CHECKS IT</span>
                  </td>
                  <td>The AI finds asks and answers; code drops anything it can&apos;t find word for word.</td>
                </tr>
                <tr>
                  <td>Fixing and tailoring</td>
                  <td>
                    <span className="tag aiq">AI, UNDER RULES</span>
                  </td>
                  <td>It rewrites your lines in the job&apos;s words. It may not add a number, a skill or a title you didn&apos;t give it.</td>
                </tr>
                <tr>
                  <td>Letters</td>
                  <td>
                    <span className="tag aiq">AI, UNDER RULES</span>
                  </td>
                  <td>Every sentence points to a line on your resume. Tap it to see which.</td>
                </tr>
                <tr>
                  <td>Sending it</td>
                  <td>
                    <span className="tag you">YOU</span>
                  </td>
                  <td>You read it, change what you like, and decide.</td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>
        <div className="hw-foot">
          <PublicFoot />
        </div>
      </Root>
    </PublicShell>
  );
}

const Root = styled.div`
& .hw-pg { max-width: 1160px; margin: 0 auto; padding: 120px 40px 120px; }
& .hw-hero h1 { margin: 0; max-width: 820px; font: 700 64px/1.02 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
& .hw-hero p { margin: 18px 0 0; max-width: 620px; font-size: 18px; line-height: 1.55; color: var(--ink-2); }
& .hw-hero p b { color: var(--ink); font-weight: 600; }

/* the checks and the marked page */
& .hw-marked { display: grid; grid-template-columns: 360px 600px; justify-content: space-between; gap: 60px; margin-top: 70px; align-items: start; }
& .hw-list { position: sticky; top: 90px; }
& .hw-grp { margin-bottom: 18px; }
& .hw-grp h2 { display: flex; justify-content: space-between; margin: 0 0 6px; padding-bottom: 6px; border-bottom: 1.5px solid var(--ink); font: 600 13px var(--ui); letter-spacing: .02em; }
& .hw-grp h2 span { font: 600 12px var(--mono); color: var(--ink-3); }
& .hw-grp ul { margin: 0; padding: 0; list-style: none; }
& .ck { width: calc(100% + 12px); display: grid; grid-template-columns: 24px 1fr auto; gap: 8px; align-items: baseline; margin: 0 -6px; padding: 4px 6px; border: 0; border-radius: 8px; background: none; text-align: left; font: 400 14px/1.35 var(--ui); color: var(--ink-2); cursor: default; transition: background .15s; }
& .ck i { display: grid; place-items: center; width: 20px; height: 20px; border: 1.2px solid var(--pencil); border-radius: 50%; font: 600 11px var(--mono); font-style: normal; color: var(--pencil); }
& .ck .p { font: 500 12px var(--mono); color: var(--ink-3); }
& .ck small { display: block; margin-top: 2px; font-size: 12.5px; color: var(--ink-3); }
& .ck:hover, & .ck.on { background: rgba(255, 225, 77, .35); color: var(--ink); }
& .ck.on i, & .ck:hover i { border-color: var(--ink); color: var(--ink); }
& .ck.on small { color: var(--ink-2); }
& .hw-mk { position: relative; padding: 64px 66px 60px 58px; }
& .m { position: absolute; z-index: 3; display: grid; place-items: center; width: 22px; height: 22px; border: 1.3px solid var(--pencil); border-radius: 50%; background: rgba(255, 255, 255, .85); font: 600 11px var(--mono); color: var(--pencil); transition: transform .2s var(--ease), background .2s, color .2s, border-color .2s, opacity .2s; }
& .m.on { transform: scale(1.25); background: var(--hl); color: var(--ink); border-color: var(--ink); }
& .dim .m:not(.on) { opacity: .3; }
& .br { position: absolute; z-index: 2; width: 10px; border: 1.3px solid var(--pencil); border-right: 0; border-radius: 6px 0 0 6px; transition: border-color .2s; }
& .br.on { border-color: var(--ink); }
& .zone { position: absolute; z-index: 1; border-radius: 3px; background: rgba(255, 225, 77, 0); pointer-events: none; transition: background .2s; }
& .zone.on { background: rgba(255, 225, 77, .38); }
& .hw-mk > *:not(.zone):not(.m):not(.br) { position: relative; z-index: 2; }

/* matching */
& .hw-match { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 0 100px; margin-top: 160px; }
& .hd2 { grid-column: 1 / -1; margin-bottom: 44px; }
& .hw-match h2, & .hw-ai h2 { margin: 0; max-width: 760px; font: 700 44px/1.05 var(--ui); letter-spacing: -.035em; text-wrap: balance; }
& .hd2 p, & .hw-ai > p { margin: 14px 0 0; max-width: 640px; font-size: 17px; line-height: 1.55; color: var(--ink-2); }
& .doc { position: relative; background: #fff; box-shadow: var(--sheet-sh); padding: 28px 30px; font: 400 13.5px/1.6 var(--doc); color: #222; }
& .doc.post { background: #0D0E10; color: rgba(255, 255, 255, .82); border-radius: 14px; }
& .doc .lb { display: block; margin-bottom: 12px; font: 600 11px var(--ui); letter-spacing: .07em; text-transform: uppercase; color: var(--ink-3); }
& .doc.post .lb { color: rgba(255, 255, 255, .45); }
& .doc ul { margin: 0; padding-left: 18px; list-style: disc; }
& .doc li { margin: 4px 0; }
& .doc .q { background: linear-gradient(transparent 52%, rgba(255, 225, 77, .9) 52%, rgba(255, 225, 77, .9) 94%, transparent 94%); color: #111; }
& .doc.post .q { background: rgba(255, 225, 77, .22); color: #fff; box-shadow: inset 0 -2px 0 var(--hl); }
& .doc .sumline { color: #aaa; }
& .doc .sumline s { text-decoration-color: var(--pen); }
& .doc .tag-s { font: 500 11.5px var(--ui); color: var(--pen); }
& .doc .sk { margin-top: 8px; }
& .vf { position: absolute; z-index: 3; left: 30px; bottom: -26px; font: 500 12.5px var(--ui); color: var(--pass); white-space: nowrap; }
& .vf::before { content: "✓ "; font-weight: 700; }
& .vf.no { color: var(--pen); }
& .vf.no::before { content: "✕ "; }
& .vf.top { top: -24px; bottom: auto; left: auto; right: 30px; }
& .doc:not(.post) .vf:not(.top) { left: auto; right: 30px; }
& .hw-th path { stroke: #B89B00; stroke-width: 1.4; opacity: .7; }
& .hw-th path.r { stroke: var(--pen); stroke-dasharray: 4 4; }
& .rules3 { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 34px; margin-top: 54px; }
& .rules3 div { padding-top: 12px; border-top: 1.5px solid var(--ink); font-size: 15px; line-height: 1.5; color: var(--ink-2); }
& .rules3 b { display: block; margin-bottom: 4px; font-weight: 600; color: var(--ink); }

/* who does what */
& .hw-ai { margin-top: 160px; }
& .hw-ai table { width: 100%; margin-top: 34px; border-collapse: collapse; font-size: 15.5px; }
& .hw-ai th { padding: 0 0 10px; text-align: left; font: 600 12px var(--ui); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
& .hw-ai td { padding: 16px 16px 16px 0; border-top: 1px solid var(--line); vertical-align: top; line-height: 1.5; color: var(--ink-2); }
& .hw-ai td:first-child { width: 22%; font-weight: 600; color: var(--ink); }
& .tag { display: inline-block; padding: 3px 8px; border-radius: 6px; font: 600 11.5px var(--mono); white-space: nowrap; }
& .tag.code { background: #0D0E10; color: #fff; }
& .tag.aiq { background: var(--hl); color: #111; }
& .tag.you { background: #fff; color: #111; box-shadow: inset 0 0 0 1px rgba(13, 14, 16, .2); }
& .hw-foot { max-width: 1160px; margin: 0 auto; padding: 0 40px 200px; }

/* narrow */
@media (max-width: 999px) {
  & .hw-pg { max-width: 680px; padding: 96px 22px 60px; }
  & .hw-hero h1 { font-size: 44px; }
  & .hw-marked, & .hw-match, & .rules3 { grid-template-columns: minmax(0, 1fr); gap: 28px; }
  & .hw-list { position: static; order: 2; }
  & .hw-mk { padding-right: 70px; }
  & .hw-match h2, & .hw-ai h2 { font-size: 32px; }
  & .vf, & .vf.top { position: static; display: block; margin-top: 10px; }
  & .doc .vf.top { margin: 0 0 10px; }
  & .hw-th { display: none; }
  & .hw-match, & .hw-ai { margin-top: 100px; }
  & .hw-foot { max-width: 680px; padding: 0 22px 190px; }
}
@media (max-width: 560px) {
  & .hw-pg { padding: 96px 16px 50px; }
  & .hw-hero h1 { font-size: 36px; }
  & .hw-mk { padding: 40px 58px 36px 30px; font-size: 12.5px; }
  & .hw-mk h3 { font-size: 22px; }
  & .hw-ai thead { display: none; }
  & .hw-ai tr { display: block; padding: 8px 0 14px; border-top: 1px solid var(--line); }
  & .hw-ai td { display: block; width: auto !important; padding: 10px 0 0; border: 0; }
  & .hw-foot { padding: 0 16px 190px; }
}
`;
