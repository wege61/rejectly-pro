"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { PRICES, money } from "@/components/marketing/pricing/plans";
import { clamp, io, K, mix, out, rough } from "../kit";
import { Foot, PillText, useKit, useScanFile } from "../Shell";
import { HomeRoot } from "./Home.styles";

/* ------------------------------------------------------------------ timeline
 * T is the scroll position in screen heights. Every moment is a range of T:
 *   0   – 1.0  the sheet rises off the desk; the headline slides away slower
 *   1.0 – 2.3  the line of light reads it, top to bottom
 *   2.35– 3.45 a red 54, drawn as big as the screen, then put in the corner
 *   3.5 – 4.6  the pen marks five lines
 *   4.65– 6.6  a job arrives, the page is rewritten in its words, its asks are answered
 */
const END = 6.7;

const NOTES = [
  { t: "side", side: "l", b: "Contact details in a side column", s: "Read into the middle of her profile." },
  { t: "sk", side: "l", b: "Skills in a table", s: "Read cell by cell, mixed into her job." },
  { t: "exp", side: "r", b: "No dates on any job", s: "Filters for “1+ year” can’t count it." },
  { t: "resp", side: "r", b: "“Responsible for data entry”", s: "What she was given, not what she did." },
  { t: "edu", side: "r", b: "“In progress”, no date", s: "Graduation filters skip her." },
] as const;

type Moment = "a" | "b" | "c" | "d" | "e" | "f" | "g";
const PILL: Record<Moment, [string, string, string, "file" | "job"]> = {
  a: ["Scroll to watch a resume get scanned.", "Or drop yours. Free, no account.", "Choose a file", "file"],
  b: ["Scanning Maya’s resume.", "Maya is an example. Yours takes about ten seconds.", "Scan mine", "file"],
  c: ["54 out of 100.", "Yours might do better. The scan is free.", "Scan mine", "file"],
  d: ["54. Five things to fix.", "Each note sits on the line that caused it.", "Scan mine", "file"],
  e: ["Paste a job. The page is rewritten in its words.", `One credit, from ${money(PRICES.single)}. Credits never expire.`, "Paste a job", "job"],
  f: ["93. Ready to send.", "Five of six asks answered from her own lines.", "Fix mine", "file"],
  g: ["About ten seconds, free.", "PDF or Word. No account.", "Choose a file", "file"],
};

export function Home() {
  const { user } = useAuth();
  const scan = useScanFile();
  const [moment, setMoment] = useState<Moment>("a");

  const ref = useKit((kit, root) => {
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
    const run = $("run"), stage = $("stage"), sw = $("sw"), hero = $("hero"), shadow = $("shadow");
    const ld = $("ld"), lx = $("lx"), lf = $("lf"), beam = $("beam"), big = $("big"), vtx = $("vtx"), gslot = $("gslot"), bigN = $("bigN");
    const ring = root.querySelector<SVGPathElement>("#ring")!;
    const capL = $("capL"), capR = $("capR"), notesBox = $("notes"), job = $("job");
    const th = root.querySelector<SVGSVGElement>("#th")!;
    const asks = Array.from($("asks").children) as HTMLElement[];
    const turn = $("turn"), turnH = $("turnH"), slot = $("slot");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    notesBox.innerHTML = "";
    const notes = NOTES.map((n, i) => {
      const el = document.createElement("div");
      el.className = `note ${n.side}`;
      el.innerHTML = `<b>${n.b}</b>${n.s}`;
      notesBox.appendChild(el);
      const pin = document.createElement("div");
      pin.className = "pin";
      pin.textContent = String(i + 1);
      notesBox.appendChild(pin);
      return { ...n, el, pin, target: ld.querySelector(`[data-t="${n.t}"]`)! };
    });

    const L = { vw: 0, vh: 0, phone: false, narrow: false, s: 1, cx: 0, cy: 0, js: 1, jx: 0, jy: 0 };
    function layout() {
      const vw = window.innerWidth, vh = stage.clientHeight;
      L.vw = vw; L.vh = vh; L.phone = vw < 600; L.narrow = vw < 1000;
      run.style.height = `${END * vh + vh}px`;
      const top = L.phone ? 72 : 80, bottom = L.phone ? 100 : 106;
      L.s = Math.min((vh - top - bottom) / 828, (vw - (L.phone ? 24 : 80)) / 640, 1);
      if (L.phone) L.s = Math.min(L.s, (vh * 0.56) / 828);
      else if (L.narrow) L.s = Math.min(L.s, (vh * 0.62) / 828);
      L.cx = vw / 2;
      L.cy = top + (L.narrow ? (828 * L.s) / 2 : (vh - top - bottom) / 2);
      if (L.phone) { L.js = Math.min(0.34, (vh * 0.38) / 828); L.jx = vw / 2; L.jy = top + (828 * L.js) / 2; }
      else if (L.narrow) { L.js = Math.min(0.5, (vh * 0.4) / 828); L.jx = vw / 2; L.jy = top + (828 * L.js) / 2; }
      else { L.js = L.s * 0.9; L.jx = vw / 2 - 250; L.jy = L.cy; }
    }

    let T = 0, target = 0, last = -1, key = "", raf = 0;
    function readScroll() {
      const r = run.getBoundingClientRect();
      target = clamp(-r.top / L.vh, 0, END + 1);
      if (reduce) T = target;
    }
    function frame() {
      T += (target - T) * 0.16;
      if (Math.abs(target - T) < 0.0004) T = target;
      if (T !== last) { draw(T); last = T; }
      raf = requestAnimationFrame(frame);
    }
    function place(el: HTMLElement, x: number, y: number, s: number, rx = 0) {
      el.style.transform = `translate(${x - 320}px,${y - 414}px) perspective(1600px) rotateX(${rx}deg) scale(${s})`;
    }

    function draw(t: number) {
      const vw = L.vw, vh = L.vh;
      /* 1. rise */
      const rise = io(K(t, 0, 1));
      const heroY = L.phone ? vh * 0.44 : vh * 0.36;
      let x = L.cx, y = mix(heroY + 828 * L.s * 0.5, L.cy, rise), s = L.s * mix(L.phone ? 1.1 : 1.12, 1, rise);
      const rx = mix(L.phone ? 32 : 44, 0, rise);
      const jb = io(K(t, 4.65, 5.05));
      x = mix(x, L.jx, jb); y = mix(y, L.jy, jb); s = mix(s, L.js, jb);
      // a slow drift while it's on stage, so the page never sits dead still
      if (t > 1) y += Math.sin((t - 1) * 1.6) * (L.phone ? 3 : 7);
      place(sw, x, y, s, rx);
      const shw = 640 * s * 0.86;
      shadow.style.width = `${shw}px`;
      shadow.style.transform = `translate(${x - shw / 2}px,${y + 414 * s - 34 + (1 - rise) * 26}px) scaleY(${mix(0.35, 1, rise)})`;
      shadow.style.opacity = String(mix(0.35, 1, rise));

      // the headline: slower than the sheet, then gone
      const hy = (L.phone ? vh * 0.14 : vh * 0.1) - t * vh * (L.phone ? 0.14 : 0.2);
      hero.style.transform = `translateY(${hy}px)`;
      hero.style.opacity = String(1 - K(t, 0.2, 0.55));

      /* 2. the scan */
      const b = io(K(t, 1.05, 2.3));
      const back = K(t, 3.0, 3.3); // after the verdict, Maya's page comes back under the pen
      const re = io(K(t, 5.05, 5.6)); // the rewrite: a second pass of light
      let beamOn = 0, beamY = 0;
      if (t > 1.0 && t < 2.42) { beamOn = Math.min(1, K(t, 1.0, 1.1) * (1 - K(t, 2.3, 2.42))); beamY = b; }
      if (t > 5.0 && t < 5.7) { beamOn = Math.min(1, K(t, 5.0, 5.08) * (1 - K(t, 5.58, 5.7))); beamY = re; }
      beam.style.opacity = String(beamOn);
      beam.style.transform = `translateY(${beamY * 828}px)`;
      if (t < 2.95) { ld.style.clipPath = `inset(${b * 100}% 0 0 0)`; ld.style.opacity = "1"; }
      else { ld.style.clipPath = `inset(${re * 100}% 0 0 0)`; ld.style.opacity = String(back); }
      lx.style.clipPath = `inset(0 0 ${(1 - b) * 100}% 0)`;
      lx.style.opacity = String(1 - back);
      lf.style.clipPath = `inset(0 0 ${(1 - re) * 100}% 0)`;
      lf.style.opacity = re > 0 ? "1" : "0";

      // captions on either side while it's read
      const capA = K(t, 1.05, 1.25) * (1 - K(t, 2.2, 2.4));
      if (!L.narrow) {
        const left = x - 320 * s, right = x + 320 * s;
        capL.style.opacity = String(capA * (1 - K(b, 0.7, 0.9)));
        capR.style.opacity = String(capA);
        capL.style.left = `${left - 340}px`; capL.style.top = `${y + 828 * s * 0.5 - 200}px`;
        capR.style.left = `${right + 44}px`; capR.style.top = `${y - 828 * s * 0.5 + 30}px`;
        capR.style.width = ""; capR.style.textAlign = "";
        // each caption rides with its half of the page: parallax against the beam
        capL.style.transform = `translateY(${-b * 50}px)`;
        capR.style.transform = `translateY(${b * 140}px)`;
      } else {
        capL.style.opacity = "0";
        capR.style.opacity = String(capA); capR.style.left = "20px"; capR.style.width = `${vw - 40}px`; capR.style.textAlign = "left";
        capR.style.top = `${y + (828 * s) / 2 + 18}px`;
        capR.style.transform = `translateY(${(1 - K(t, 1.05, 1.4)) * 30}px)`;
      }

      /* 3. the verdict */
      const vIn = K(t, 2.35, 2.55), vRing = io(K(t, 2.45, 2.95)), vMove = io(K(t, 3.0, 3.45));
      const g = gslot.getBoundingClientRect();
      const bigW = 600, bigH = 480;
      const bs0 = Math.min((vw * (L.phone ? 0.95 : 0.6)) / bigW, (vh * 0.58) / bigH);
      const bx0 = vw / 2 - (bigW * bs0) / 2, by0 = vh * (L.phone ? 0.38 : 0.42) - (bigH * bs0) / 2;
      const bs1 = (g.width / bigW) * 1.25, bx1 = g.left + g.width / 2 - (bigW * bs1) / 2, by1 = g.top + g.height / 2 - (bigH * bs1) / 2;
      let bs = mix(bs0, bs1, vMove), bx = mix(bx0, bx1, vMove), byy = mix(by0, by1, vMove);
      if (t > 3.45) { bs = bs1; bx = bx1; byy = by1; }
      big.style.transform = `translate(${bx}px,${byy}px) scale(${bs})`;
      big.style.opacity = String(t < 2.35 ? 0 : t < 2.55 ? vIn : 1);
      const grade = t < 5.4 ? 54 : 93;
      big.classList.toggle("ok", grade > 80);
      bigN.textContent = String(grade);
      const ringDraw = t < 5.35 ? vRing : io(K(t, 5.42, 5.75));
      ring.style.strokeDasharray = "1";
      ring.style.strokeDashoffset = String(1 - ringDraw);
      bigN.style.opacity = String(t > 5.3 && t < 5.4 ? 1 - K(t, 5.3, 5.36) : 1);
      // the page steps back while the number stands in front of it
      const dim = vIn * (1 - vMove);
      sw.style.opacity = String(1 - dim * 0.84);
      sw.style.filter = dim > 0.01 ? `blur(${dim * 3}px)` : "none";
      vtx.style.opacity = String(K(t, 2.6, 2.75) * (1 - K(t, 2.95, 3.1)));
      vtx.style.top = `${by0 + bigH * bs0 - (L.phone ? 10 : 20)}px`;
      vtx.style.transform = `translateY(${(1 - K(t, 2.6, 2.9)) * 30 - K(t, 2.95, 3.2) * 40}px)`;

      /* 4. the pen */
      const sr = sw.getBoundingClientRect();
      let paths = "";
      const lastY = { l: -1e9, r: -1e9 }, nAlpha = 1 - K(t, 4.6, 4.8);
      let listY = sr.bottom + 14;
      notes.forEach((n, i) => {
        const a = K(t, 3.55 + i * 0.2, 3.75 + i * 0.2) * nAlpha;
        const tg = n.target.getBoundingClientRect();
        const px = n.side === "l" ? tg.left : tg.right, py = tg.top + tg.height / 2;
        n.el.style.opacity = String(a);
        if (!L.narrow) {
          n.el.style.width = "250px"; n.el.style.textAlign = "";
          n.el.innerHTML = `<b>${n.b}</b>${n.s}`;
          const ny = Math.max(py - 12, lastY[n.side] + 14);
          lastY[n.side] = ny + n.el.offsetHeight;
          const nx = n.side === "l" ? sr.left - 300 : sr.right + 50;
          n.el.style.left = `${nx}px`; n.el.style.top = `${ny}px`;
          n.el.style.transform = `translateX(${(1 - out(a)) * (n.side === "l" ? -24 : 24)}px)`;
          const ax = n.side === "l" ? nx + 258 : nx - 8, ay = ny + 13;
          if (a > 0.01) {
            const d = rough.arrow(ax, ay, px + (n.side === "l" ? -5 : 5), py, i * 7 + 2, n.side === "l" ? -0.12 : 0.12);
            paths += `<path class="red" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - out(a)}" opacity="${0.85 * a}" d="${d}"/>`;
          }
          n.pin.style.opacity = "0";
        } else {
          // narrow: numbered pins on the page, the notes listed under it
          n.pin.style.opacity = String(a); n.pin.style.left = `${px}px`; n.pin.style.top = `${py}px`;
          n.el.style.left = "20px"; n.el.style.width = `${vw - 40}px`; n.el.style.textAlign = "left";
          n.el.style.top = `${listY}px`;
          n.el.innerHTML = `<b>${i + 1}. ${n.b}</b>${L.phone ? "" : n.s}`;
          listY += n.el.offsetHeight + 6;
          n.el.style.transform = `translateY(${(1 - out(a)) * 12}px)`;
        }
      });

      /* 5. the job */
      const ja = K(t, 4.75, 5.05);
      job.style.opacity = String(ja);
      if (L.phone) { job.style.width = `${vw - 40}px`; job.style.left = "20px"; job.style.top = `${L.jy + (828 * L.js) / 2 + 52}px`; }
      else if (L.narrow) { const w = Math.min(600, vw - 80); job.style.width = `${w}px`; job.style.left = `${(vw - w) / 2}px`; job.style.top = `${L.jy + (828 * L.js) / 2 + 40}px`; }
      else { job.style.width = "440px"; job.style.left = `${L.jx + 320 * L.js + 64}px`; job.style.top = `${L.cy - (828 * L.js) / 2}px`; }
      // the asks rise faster than the page: parallax
      const flow = K(t, 5.3, 6.5);
      const lift = L.phone ? flow * 36 : flow * 60;
      job.style.transform = `translateY(${(1 - out(ja)) * 70 - lift}px)`;
      asks.forEach((li, i) => {
        const on = t > 5.65 + i * 0.14;
        li.classList.toggle("on", on);
        lf.querySelectorAll(`mark[data-m="${i}"]`).forEach((m) => m.classList.toggle("on", on && i < 5));
        if (on && i < 5 && !L.narrow) {
          const em = li.querySelector("em")!.getBoundingClientRect();
          const tgt = lf.querySelector(`[data-a="${i}"]`);
          if (tgt) {
            const tr = tgt.getBoundingClientRect();
            const ax = li.getBoundingClientRect().left - 10, ay = em.top + em.height / 2, px = sr.right - 4, py = tr.top + tr.height / 2;
            const k = K(t, 5.65 + i * 0.14, 5.8 + i * 0.14);
            paths += `<path class="blue" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - k}" opacity=".55" d="M${ax} ${ay} C ${(ax + px) / 2} ${ay}, ${(ax + px) / 2} ${py}, ${px} ${py}"/>`;
          }
        }
      });
      th.innerHTML = paths;

      /* the pill says what this moment means */
      const k: Moment = t < 1.0 ? "a" : t < 2.35 ? "b" : t < 3.5 ? "c" : t < 4.7 ? "d" : t < 6.0 ? "e" : t < END + 0.5 ? "f" : "g";
      if (k !== key) { key = k; setMoment(k); }
    }

    /* after the stage: plain parallax */
    function drift() {
      const vh = window.innerHeight;
      const c2 = clamp(turn.getBoundingClientRect().top / vh, -1, 1);
      turnH.style.transform = `translateY(${c2 * vh * 0.22}px)`;
      slot.style.transform = `translateY(${c2 * vh * 0.42}px) rotate(${c2 * -4}deg)`;
    }
    const onResize = () => { layout(); readScroll(); last = -1; drift(); };
    const onScroll = () => { readScroll(); drift(); };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    layout(); readScroll(); T = target; drift();
    raf = requestAnimationFrame(frame);
    // fonts can change line heights: measure again once they're in
    document.fonts?.ready.then(() => { last = -1; });

    root.querySelectorAll(".rules .lie").forEach((el, i) => kit.mark(el, "strike", { w: window.innerWidth < 600 ? 4 : 6, seed: i * 5 + 1, at: 0.7 }));

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  });

  const p = PILL[moment];
  const jobHref = user ? ROUTES.APP.JOBS : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(ROUTES.APP.JOBS)}`;
  const pill = (
    <>
      <PillText k={moment} b={p[0]} s={p[1]} />
      {p[3] === "job" ? (
        <Link className="btn" href={jobHref}>
          {p[2]}
        </Link>
      ) : (
        <button className="btn" type="button" onClick={scan.pick}>
          {p[2]}
        </button>
      )}
    </>
  );

  return (
    <HomeRoot current="home" bar="clear" rootRef={ref} drop={scan.drop} pill={pill} className={scan.dragging ? "over" : ""}>
      {scan.field}
      <div id="run">
        <div className="stage" id="stage">
          <div className="hero" id="hero">
            <p className="a">Before anyone reads your resume,</p>
            <h1 className="b">a machine does.</h1>
          </div>

          <div className="shadow" id="shadow" />
          <div className="sw" id="sw" aria-hidden="true">
            <div className="sheet">
              {/* what Maya made */}
              <div className="ly d" id="ld">
                <div className="sd">
                  <h5>Contact me</h5>
                  <div data-t="side">
                    <div className="ic"><i />maya.chen@mail.com</div>
                    <div className="ic"><i />(555) 014-2290</div>
                    <div className="ic"><i />Lakeside, CA</div>
                  </div>
                  <h5>Computer skills</h5>
                  <table data-t="sk">
                    <tbody>
                      <tr><td>SQL</td><td>Excel</td></tr>
                      <tr><td>Python</td><td>Tableau</td></tr>
                    </tbody>
                  </table>
                  <h5>Strengths</h5>
                  <div className="bars">
                    <div>Teamwork<s style={{ "--w": "86%" } as React.CSSProperties} /></div>
                    <div>Communication<s style={{ "--w": "74%" } as React.CSSProperties} /></div>
                    <div>Creativity<s style={{ "--w": "80%" } as React.CSSProperties} /></div>
                  </div>
                  <h5>Languages</h5>
                  English, Mandarin
                </div>
                <div className="mn">
                  <h3>Maya Chen</h3>
                  <div className="rtg">Student</div>
                  <h5>Profile</h5>
                  <p>Economics student who loves working with data and telling stories with numbers.</p>
                  <h5>Experience</h5>
                  <p><b data-t="exp">Halden Analytics, Intern</b></p>
                  <ul>
                    <li>Helped the team with weekly reports in Tableau</li>
                    <li><span data-t="resp">Responsible for data entry</span></li>
                    <li>Attended client meetings</li>
                  </ul>
                  <p><b>Marketing Society, Volunteer</b> <span className="dt">2024 – now</span></p>
                  <ul><li>Social media and events</li></ul>
                  <h5>Projects</h5>
                  <ul>
                    <li>Worked on a group project predicting churn</li>
                    <li>Used Python and made charts for class</li>
                  </ul>
                  <h5>Education</h5>
                  <p><b>Lakeside University</b></p>
                  <p><span data-t="edu">Economics, in progress</span></p>
                  <h5>Activities</h5>
                  <p>Marketing Society, Chess Club, Hiking</p>
                </div>
              </div>
              {/* what an ATS reads */}
              <div className="ly x" id="lx">
                CONTACT ME Maya Chen<br />
                maya.chen@mail.com STUDENT<br />
                <u>(555) 014-2290 PROFILE Economics</u><br />
                <u>Lakeside, CA student who loves working</u><br />
                COMPUTER SKILLS with data and telling stories<br />
                <u>SQL Excel with numbers. EXPERIENCE</u><br />
                <u>Python Tableau Halden Analytics, Intern</u><br />
                STRENGTHS • Helped the team with weekly<br />
                Teamwork reports in Tableau<br />
                Communication • Responsible for data entry<br />
                Creativity • Attended client meetings<br />
                LANGUAGES Marketing Society, Volunteer<br />
                English, Mandarin 2024 – now<br />
                • Social media and events<br />
                PROJECTS • Worked on a group project<br />
                predicting churn • Used Python and made<br />
                charts for class EDUCATION Lakeside<br />
                University Economics, in progress<br />
                ACTIVITIES Marketing Society, Chess Club,<br />
                Hiking
              </div>
              {/* rewritten for the job */}
              <div className="ly f" id="lf">
                <h3>Maya Chen</h3>
                <div className="ct">Data Analyst</div>
                <div className="ct">Lakeside, CA  •  (555) 014-2290  •  maya.chen@mail.com  •  linkedin.com/in/mayachen</div>
                <h4>Summary</h4>
                <p>
                  Economics graduate (B.S., May 2026) with a data analyst internship. Builds <mark data-m="0">weekly dashboards in Tableau</mark> and writes the{" "}
                  <mark data-m="2">SQL</mark> behind them; cleaned 12,000 CRM records.
                </p>
                <h4>Experience</h4>
                <div className="rw">Data Analyst Intern <span>Jun 2025 – Aug 2025</span></div>
                <div className="sb">Halden Analytics, Lakeside, CA</div>
                <ul>
                  <li data-a="0">Rebuilt the team’s <mark data-m="0">weekly sales report as a Tableau dashboard</mark>, cutting prep from 5 hours to 40 minutes</li>
                  <li data-a="1">Cleaned and merged 14 months of <mark data-m="1">CRM data</mark> (12,000 records) and flagged 3% duplicates</li>
                  <li>Presented regional trends to 8 account managers</li>
                </ul>
                <div className="rw">Marketing Society Volunteer <span>Sep 2024 – May 2026</span></div>
                <div className="sb">Lakeside University</div>
                <ul><li>Ran the society’s social media calendar; grew followers from 400 to 1,100</li></ul>
                <h4>Projects</h4>
                <div className="rw">Subscription churn analysis <span>Jan 2026 – May 2026</span></div>
                <ul>
                  <li data-a="3">With a team of 4, built a logistic regression in <mark data-m="3">Python</mark> on 7,043 customers; flagged cancellations with 80% accuracy</li>
                </ul>
                <h4>Education</h4>
                <div className="rw" data-a="4">
                  <span style={{ fontWeight: 700 }}>B.S. <mark data-m="4">Economics</mark>, minor in Statistics</span>
                  <span>May 2026</span>
                </div>
                <div className="sb">Lakeside University, Lakeside, CA</div>
                <h4>Skills</h4>
                <p data-a="2"><b>Languages</b>  <mark data-m="2">SQL</mark>, Python (pandas), R</p>
                <p><b>Tools</b>  Tableau, Excel (pivot tables, XLOOKUP), Google BigQuery</p>
              </div>
              <div className="beam" id="beam" />
              <div className="gslot" id="gslot" />
            </div>
          </div>

          <div className="cap l" id="capL"><b>What Maya made.</b><span>A designed template: two columns, a table, skill bars.</span></div>
          <div className="cap r" id="capR"><b>What an ATS reads.</b><span>One line, straight across both columns. Her phone number lands in her profile.</span></div>

          <svg className="th" id="th" aria-hidden="true" />
          <div id="notes" aria-hidden="true" />

          <div className="big" id="big" aria-hidden="true">
            <svg viewBox="0 0 600 480">
              <path id="ring" pathLength={1} d="M330 70 C470 62 560 150 548 250 C536 360 420 420 290 414 C150 408 52 340 56 236 C60 130 170 64 312 74 C352 77 388 86 418 100" />
            </svg>
            <b id="bigN">54</b>
          </div>
          <div className="vtx" id="vtx"><b>out of 100.</b><span>Nineteen checks, run as code, not AI. The same file gets the same score every time.</span></div>

          <div className="job" id="job">
            <div className="band">Brightline Health <span>Data Analyst, Chicago</span></div>
            <ul className="asks" id="asks">
              <li>Build <em>weekly dashboards in Tableau</em></li>
              <li>Keep <em>CRM data</em> clean and accurate</li>
              <li>Write <em>SQL</em> against our claims warehouse</li>
              <li><em>Python</em> for analysis</li>
              <li>A degree in <em>Economics</em> or similar</li>
              <li className="miss">Experience with <em>Looker</em><small>Not on Maya’s resume, so not on the page. We don’t write it in.</small></li>
            </ul>
          </div>
        </div>
      </div>

      <section className="rules ink" id="rules">
        <p data-k=".10"><span className="lie">Beat the bots.</span></p>
        <p data-k=".22"><span className="lie">Guaranteed interviews.</span></p>
        <p data-k=".16"><span className="lie">Led the team.</span> Helped the team.</p>
        <p data-k=".28">We show you what an ATS reads.</p>
        <p data-k=".20" className="dim">A person still decides.</p>
        <p className="fn" data-k=".12">
          There are no reviews on this page. We don’t have enough yet, and we won’t make them up. Maya is an example, not a customer.
        </p>
      </section>

      <section className="turn" id="turn">
        <h2 id="turnH">Your turn.</h2>
        <div className="slot" id="slot">
          <b>Drop your resume anywhere.</b>
          <span>PDF or Word. 19 checks, free, no account.</span>
          <button className="btn" type="button" onClick={scan.pick}>
            Choose a file
          </button>
        </div>
        <Foot />
      </section>
    </HomeRoot>
  );
}
