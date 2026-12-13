"use client";

import { useState } from "react";
import { clamp, K, out, rough } from "../kit";
import { Foot, PillText, useKit, useScanFile } from "../Shell";
import { HowRoot } from "./How.styles";

/*
 * /how-it-works: the nineteen checks numbered in pencil on one resume as you scroll, the points
 * adding up; matching, where everything shown is a quote; and who does what. The groups, checks
 * and points come from the scorer itself (see the route), so they can't drift.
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

/* How each check reads here, and the line on Maya's page it is numbered beside. */
const CHECK: Record<string, { n: string; s?: string; z: string }> = {
  single_column: { n: "One column", s: "Read top to bottom, in order.", z: "name" },
  no_pipes: { n: "No table pipes", s: "A | between contact details is fine.", z: "ct" },
  contact_in_body: { n: "Contact details in the body", s: "Many ATS skip headers and footers.", z: "ct" },
  standard_bullets: { n: "Plain bullets", s: "-, * or •.", z: "b1" },
  no_special_chars: { n: "No emoji or symbols", z: "b2" },
  no_creative_dividers: { n: "Plain section lines", s: "No ═══ or ★★★.", z: "hsum" },
  has_experience: { n: "An Experience or Projects heading", z: "hx" },
  has_education: { n: "An Education heading", z: "he" },
  has_skills: { n: "A Skills heading", z: "hs" },
  has_email: { n: "An email", z: "em" },
  has_phone: { n: "A phone number", z: "ph" },
  has_linkedin: { n: "A LinkedIn link", z: "li" },
  has_summary: { n: "A summary", z: "hsum" },
  quantified_achievements: { n: "Numbers you can back up", s: "12,000 records, a team of 8.", z: "num" },
  consistent_dates: { n: "One date format", s: "Jun 2025 everywhere, not 06/25.", z: "dt" },
  has_skills_listed: { n: "Skills listed one by one", s: "Not hidden in sentences.", z: "sk" },
  word_count: { n: "A sensible length", s: "Enough to read: 150 words or more.", z: "end" },
  white_space: { n: "Space between sections", z: "gap" },
  bullet_structure: { n: "Bullets that end", s: "Under two lines each.", z: "b1" },
};

export function How({ groups }: { groups: CheckGroup[] }) {
  const scan = useScanFile();
  const [done, setDone] = useState(false);

  const C = groups.flatMap((g) =>
    g.checks.map((c) => {
      const k = CHECK[c.id] || { n: c.name, z: "end" };
      return { g: GROUP_TITLE[g.key] || g.key, gp: g.points, n: k.n, s: k.s || "", p: c.points, z: k.z };
    })
  );
  const total = C.reduce((a, c) => a + c.p, 0);

  const ref = useKit((kit, root) => {
    const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const pg = $("pg"), pgw = $("pgw"), lst = $("lst"), grp = $("grp"), now = $("now"), tot = $("tot");
    lst.innerHTML = C.map(() => "<li></li>").join("");
    const lis = Array.from(lst.children) as HTMLElement[];

    // a pencil number in the right margin beside each check's line; the page is 640 × 828
    pg.querySelector("svg.mk")?.remove();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "mk");
    svg.setAttribute("aria-hidden", "true");
    pg.appendChild(svg);
    function place() {
      const narrow = window.innerWidth < 1000, vh = window.innerHeight;
      const avail = narrow ? Math.min(window.innerWidth - 44, (vh * 0.5 * 640) / 828) : Math.min(560, ((vh - 200) * 640) / 828);
      const s = avail / 640;
      pg.style.transform = `scale(${s})`;
      pgw.style.width = `${640 * s}px`;
      pgw.style.height = `${828 * s}px`;
      const pr = pg.getBoundingClientRect(), used: Record<string, number> = {};
      const marks = C.map((c) => {
        const r = pg.querySelector(`[data-z="${c.z}"]`)!.getBoundingClientRect();
        const y = (r.top - pr.top) / s + Math.min(10, r.height / s / 2);
        const k = (used[c.z] = (used[c.z] || 0) + 1);
        return { x: 612 - (k - 1) * 36, y };
      });
      svg.innerHTML = marks
        .map(
          (m, i) =>
            `<g data-m="${i}" opacity="0"><path class="pencil" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.ellipse(m.x, m.y, 16, 14, i * 3 + 2)}"/><text x="${m.x}" y="${m.y + 6}" text-anchor="middle">${i + 1}</text></g>`
        )
        .join("");
    }
    kit.fit(place);

    let wasDone = false;
    kit.scene($("ck"), 4.2, (p) => {
      const f = p * (C.length + 0.6), idx = Math.min(C.length - 1, Math.max(0, Math.floor(f - 0.3)));
      let sum = 0;
      C.forEach((c, i) => {
        const a = clamp(f - i - 0.3, 0, 1);
        const g = svg.querySelector(`[data-m="${i}"]`);
        if (g) {
          g.setAttribute("opacity", a > 0 ? "1" : "0");
          (g.firstChild as SVGPathElement).style.strokeDashoffset = String(1 - out(a));
          (g.lastChild as SVGTextElement).setAttribute("opacity", String(K(a, 0.4, 1)));
        }
        lis[i].classList.toggle("on", a >= 1);
        if (a >= 1) sum += c.p;
      });
      const c = C[idx], shown = f > 0.4;
      grp.innerHTML = shown ? `<b>${c.g}</b>, ${c.gp} points` : "Scroll to run them";
      now.innerHTML = shown ? `${idx + 1}. ${c.n} <small>${c.s ? `${c.s} ` : ""}${c.p}${c.p === 1 ? " point." : " points."}</small>` : "Maya’s resume, after it was fixed.";
      tot.textContent = String(sum);
      const d = sum === total;
      if (d !== wasDone) { wasDone = d; setDone(d); }
    });

    // matching: each ask lights as it reaches the middle of the screen, its wire to the answer drawn after it
    const asks = Array.from(root.querySelectorAll<HTMLElement>("[data-q]"));
    const qgrid = $("qgrid"), wires = root.querySelector<SVGSVGElement>("#wires")!;
    kit.each((_y, vh) => {
      const g = qgrid.getBoundingClientRect();
      let d = "";
      asks.forEach((a) => {
        const r = a.getBoundingClientRect(), on = r.top < vh * 0.6;
        a.classList.toggle("on", on);
        const t = root.querySelector(`[data-a="${a.dataset.q}"]`);
        if (!t || window.innerWidth < 1000) return;
        const q = out(clamp((vh * 0.6 - r.top) / (vh * 0.12), 0, 1));
        const sp = a.querySelector("span")!.getBoundingClientRect(), tr = t.getBoundingClientRect();
        const x1 = sp.right + 8 - g.left, y1 = sp.top + sp.height / 2 - g.top, x2 = tr.left - 8 - g.left, y2 = tr.top + tr.height / 2 - g.top;
        d += `<path pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - q}" d="M${x1} ${y1} C${(x1 + x2) / 2} ${y1},${(x1 + x2) / 2} ${y2},${x2} ${y2}"/>`;
      });
      wires.innerHTML = d;
    });

    kit.mark($("sum"), "strike", { cls: "pencil", w: 1.8, at: 0.62 });
  });

  const pill = (
    <>
      {done ? (
        <PillText k="done" b={`${total}. All ${C.length} pass.`} s={`${total} means the checks pass. It isn’t a chance of being hired.`} />
      ) : (
        <PillText k="run" b="Every check, on one page." s={`The same ${C.length} run on yours, free.`} />
      )}
      <button className="btn" type="button" onClick={scan.pick}>
        Scan mine
      </button>
    </>
  );

  return (
    <HowRoot current="how" rootRef={ref} drop={scan.drop} pill={pill}>
      {scan.field}
      <section className="top wrap">
        <h1 className="h1">Nineteen checks. One page. No secrets.</h1>
        <p className="lede">
          An applicant tracking system turns your resume into text before a person sees it. Scroll, and every check we run on that text is marked on one
          resume, with the points it’s worth.
        </p>
      </section>

      <section className="scene ck" id="ck">
        <div className="stick">
          <div className="stage">
            <div className="pgw" id="pgw" aria-hidden="true">
              <div className="pg" id="pg">
                <h3 data-z="name">Maya Chen</h3>
                <div className="ct" data-z="ct">
                  <span data-z="em">maya.chen@mail.com</span>  •  <span data-z="ph">(555) 014-2290</span>  •  Lakeside, CA  •{"  "}
                  <span data-z="li">linkedin.com/in/mayachen</span>
                </div>
                <h4 data-z="hsum">Summary</h4>
                <p>Economics graduate (B.S., May 2026) with a data analyst internship. Builds weekly dashboards in Tableau and writes the SQL behind them.</p>
                <h4 data-z="hx">Experience</h4>
                <div className="rw">Data Analyst Intern <span data-z="dt">Jun 2025 – Aug 2025</span></div>
                <div className="sb">Halden Analytics, Lakeside, CA</div>
                <ul>
                  <li data-z="b1">Rebuilt the team’s weekly sales report as a Tableau dashboard, cutting prep from 5 hours to 40 minutes</li>
                  <li data-z="num">Cleaned and merged 14 months of CRM data (<span>12,000</span> records) and flagged 3% duplicates</li>
                  <li>Presented regional trends to 8 account managers</li>
                </ul>
                <div className="rw">Marketing Society Volunteer <span>Sep 2024 – May 2026</span></div>
                <div className="sb">Lakeside University</div>
                <ul><li data-z="b2">Ran the society’s social media calendar; grew followers from 400 to 1,100</li></ul>
                <h4 data-z="gap">Projects</h4>
                <div className="rw">Subscription churn analysis <span>Jan 2026 – May 2026</span></div>
                <ul><li>With a team of 4, built a logistic regression in Python on 7,043 customers; flagged cancellations with 80% accuracy</li></ul>
                <h4 data-z="he">Education</h4>
                <div className="rw">B.S. Economics, minor in Statistics <span>May 2026</span></div>
                <div className="sb">Lakeside University, Lakeside, CA</div>
                <h4 data-z="hs">Skills</h4>
                <p data-z="sk"><b>Languages</b>  SQL, Python (pandas), R</p>
                <p><b>Tools</b>  Tableau, Excel (pivot tables, XLOOKUP), Google BigQuery</p>
                <p data-z="end"><b>Certifications</b>  Google Data Analytics Certificate (Coursera), 2025</p>
              </div>
            </div>
            <div className="side">
              <div className="grp" id="grp">Scroll to run them</div>
              <div className="now" id="now" aria-live="polite">Maya’s resume, after it was fixed.</div>
              <div className="tot"><b id="tot">0</b><span>of {total} points</span></div>
              <ul className="lst" id="lst" aria-hidden="true" />
            </div>
          </div>
        </div>
        <ol className="sr">
          {C.map((c) => (
            <li key={c.n + c.z}>
              {c.g}: {c.n}, {c.p} {c.p === 1 ? "point" : "points"}
            </li>
          ))}
        </ol>
      </section>

      <section className="qt wrap">
        <h2 className="h2">Matching: everything we show you is a quote.</h2>
        <p className="lede">
          An AI reads the posting and your resume. Before anything reaches you, code checks both ends: the ask is in the posting, word for word, and the
          answer is a line on your resume. If either is missing, it isn’t shown as found.
        </p>
        <div className="qgrid" id="qgrid">
          <div className="post" data-k=".06">
            <small>The posting, Brightline Health</small>
            <p data-q="0">Own <span>weekly dashboards in Tableau</span> for the care team</p>
            <p data-q="1">Write <span>SQL</span> against our claims warehouse</p>
            <p data-q="2">Clear reporting for <span>non-technical teams</span></p>
            <p data-q="3">Comfort with <span>Excel</span>; healthcare data is a plus</p>
          </div>
          <div className="res" data-k="-.05">
            <small>Maya’s resume</small>
            <div className="strip sum" id="sum">Explains numbers clearly to people who don’t live in spreadsheets.</div>
            <div className="pc" id="sumnote"><b>Her summary isn’t proof.</b>It’s her describing herself, so it can’t answer an ask.</div>
            <div className="strip" data-a="0">Rebuilt the team’s <mark>weekly sales report as a Tableau dashboard</mark></div>
            <div className="strip" data-a="1"><b>Languages</b> <mark>SQL</mark>, Python (pandas), R</div>
            <div className="strip" data-a="3"><b>Tools</b> Tableau, <mark>Excel</mark> (pivot tables, XLOOKUP)</div>
          </div>
          <svg className="wires" id="wires" aria-hidden="true" />
        </div>
        <div className="rules3">
          <div className="rise"><b>The posting’s own words.</b><span>When a posting is a list, we take its items as they are. We don’t summarize what they want.</span></div>
          <div className="rise"><b>Your own lines.</b><span>An answer is a line you wrote, marked where it matches. Nothing is paraphrased.</span></div>
          <div className="rise"><b>Gaps stay gaps.</b><span>If nothing answers an ask, it’s marked in red. A letter names it as something you’d learn, never as something you did.</span></div>
        </div>
      </section>

      <section className="who ink">
        <div className="wrap">
          <h2 className="h2">Code where it can be. AI where it helps. You decide.</h2>
          <p className="lede">Rejectly uses an AI model to read and write. Resumes you upload are sent to that model to do it.</p>
          <div className="steps">
            <div className="st" data-k=".08"><b>The scan</b><div><em>Code.</em><span>Nineteen rules. The same file gets the same answers every time. Free.</span></div></div>
            <div className="st" data-k=".14"><b>Matching</b><div><em>AI, and code checks it.</em><span>The AI finds asks and answers; code drops anything it can’t find word for word.</span></div></div>
            <div className="st" data-k=".2"><b>Fixing</b><div><em>AI, under rules.</em><span>It rewrites your lines in the job’s words. It may not add a number, a skill or a title you didn’t give it.</span></div></div>
            <div className="st" data-k=".26"><b>Letters</b><div><em>AI, under rules.</em><span>Every sentence points to a line on your resume.</span></div></div>
            <div className="st you" data-k=".32"><b>Sending it</b><div><em>You.</em><span>You read it, change what you like, and decide.</span></div></div>
          </div>
        </div>
      </section>

      <Foot style={{ marginTop: "12vh" }} />
    </HowRoot>
  );
}
