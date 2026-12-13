"use client";

import { useState } from "react";
import { K, out, rough } from "../kit";
import { Foot, PillText, useKit, useScanFile } from "../Shell";
import { AboutRoot } from "./About.styles";

/*
 * /about: four polite rejection slips fall onto the desk and the pen crosses each one out;
 * "why?" is circled; then the letter we wished we'd gotten, with pencil notes in its margin
 * and a signature.
 */

const SL = [
  { r: -6, x: -330, y: 10, d: "Mar 3", t: "Thank you for your interest in the position. After careful consideration, we have decided to move forward with other candidates." },
  { r: 4, x: 300, y: -30, d: "Mar 11", t: "We received a large number of qualified applications, and unfortunately we will not be moving forward with yours at this time." },
  { r: -2, x: -70, y: 70, d: "Mar 19", t: "Your application was not selected for further consideration. We wish you the best of luck in your search." },
  { r: 7, x: 150, y: 120, d: "Apr 2", t: "Unfortunately, we have decided not to proceed. We will keep your resume on file." },
];

const NOTES = [
  { to: "l2", b: "Code where it can be.", s: "The scan is 19 rules: same file, same answers." },
  { to: "l3", b: "Nothing invented.", s: "Every number on your resume is one you gave us." },
  { to: "l4", b: "A person reads it.", s: "hello@rejectly.pro goes to us, not a bot." },
];

export function About() {
  const scan = useScanFile();
  const [late, setLate] = useState(false);

  const ref = useKit((kit, root) => {
    const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
    const slips = Array.from(root.querySelectorAll<HTMLElement>(".slip"));
    const why = $("why"), hd = $("hd"), so = $("so"), slipsBox = $("slips"), margin = $("margin");

    // the pen crosses each slip out
    function marks() {
      slips.forEach((el, i) => {
        let svg = el.querySelector("svg");
        if (!svg) {
          svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("class", "mk");
          svg.setAttribute("aria-hidden", "true");
          el.appendChild(svg);
        }
        const w = el.offsetWidth, h = el.offsetHeight;
        svg.innerHTML =
          `<path class="pen" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.line(14, 34, w - 14, h - 14, i * 9 + 4, 0.04)}"/>` +
          `<path class="pen" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.line(w - 18, 30, 18, h - 18, i * 9 + 7, 0.03)}"/>`;
      });
      if (!why.querySelector("svg")) why.insertAdjacentHTML("beforeend", '<svg class="mk" aria-hidden="true"><path class="pen" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>');
      const w = why.offsetWidth, h = why.offsetHeight;
      why.querySelector("path")!.setAttribute("d", rough.ellipse(w * 0.8, h * 0.8, w * 0.62, h * 0.62, 5));
    }
    // pencil notes in the letter's margin, each beside its paragraph
    function place() {
      if (window.innerWidth < 1000) return;
      const mr = margin.getBoundingClientRect();
      let last = 0;
      margin.querySelectorAll<HTMLElement>(".pc").forEach((n) => {
        const t = $(n.dataset.to!), y = Math.max(t.getBoundingClientRect().top - mr.top, last);
        n.style.top = `${y}px`;
        last = y + n.offsetHeight + 24;
      });
    }
    kit.fit(() => {
      marks();
      place();
    });

    let wasLate = false;
    kit.scene($("pile"), 3, (p) => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const narrow = vw < 1000, sc = narrow ? Math.min(0.62, (vw - 250) / 500) : 1;
      slips.forEach((el, i) => {
        // each slip falls at its own speed: the nearer it is, the faster it moves
        const a = out(K(p, i * 0.06, 0.3 + i * 0.06)), s = SL[i];
        const fy = (1 - a) * (vh * (0.6 + i * 0.18)), drift = -p * (40 + i * 30);
        el.style.transform = `translate(${s.x * sc}px,${s.y * sc + fy + drift}px) rotate(${s.r + (1 - a) * (i % 2 ? 12 : -12)}deg) scale(${narrow ? 0.9 : 1})`;
        el.style.opacity = String(a);
        el.querySelectorAll<SVGPathElement>("path").forEach((pt, j) => (pt.style.strokeDashoffset = String(1 - out(K(p, 0.38 + i * 0.07 + j * 0.03, 0.46 + i * 0.07 + j * 0.03)))));
      });
      const wa = K(p, 0.7, 0.78);
      why.style.opacity = String(wa);
      why.style.left = `${vw / 2 + (narrow ? 40 : 250)}px`;
      why.style.top = `${vh * (narrow ? 0.36 : 0.3)}px`;
      why.style.transform = `rotate(-8deg) translateY(${(1 - wa) * 20}px)`;
      const wp = why.querySelector<SVGPathElement>("path");
      if (wp) wp.style.strokeDashoffset = String(1 - out(K(p, 0.76, 0.88)));
      hd.style.opacity = String(1 - K(p, 0.84, 0.92));
      hd.style.transform = `translateY(${-p * 60}px)`;
      const sa = K(p, 0.88, 0.98);
      so.style.opacity = String(sa);
      so.style.transform = `translateY(${(1 - sa) * 30}px)`;
      slipsBox.style.opacity = String(1 - sa * 0.75);
      const l = p >= 0.85;
      if (l !== wasLate) { wasLate = l; setLate(l); }
    });

    margin.querySelectorAll<HTMLElement>(".pc").forEach((n, i) =>
      kit.mark(n.querySelector("b"), "arrow", { to: $(n.dataset.to!), cls: "pencil", w: 1.8, tx: -10, ty: 14, bend: -0.15, seed: i + 3, at: 0.7 })
    );
  });

  const pill = (
    <>
      {late ? (
        <PillText k="b" b="See what an ATS reads in yours." s="19 checks, free, no account." />
      ) : (
        <PillText k="a" b="Four polite noes." s="Not one of them said why." />
      )}
      <button className="btn" type="button" onClick={scan.pick}>
        Scan free
      </button>
    </>
  );

  return (
    <AboutRoot current="about" rootRef={ref} drop={scan.drop} pill={pill}>
      {scan.field}
      <section className="scene pile" id="pile">
        <div className="stick">
          <div className="stage">
            <h1 className="h2" id="hd">
              Every no was polite.<span className="l2">None of them said why.</span>
            </h1>
            <div className="slips" id="slips" aria-hidden="true">
              {SL.map((s) => (
                <div className="slip" key={s.d}>
                  <small>
                    <span>Re: Your application</span>
                    <span>{s.d}</span>
                  </small>
                  {s.t}
                </div>
              ))}
            </div>
            <div className="why" id="why" aria-hidden="true">
              why?
            </div>
            <div className="so" id="so">
              <b>So we built the thing that does.</b>
              <span>Rejectly shows you what an applicant tracking system reads in your resume, and what to fix before you send it.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="lt wrap">
        <div className="head">
          <h2 className="h2">The letter we wished we’d gotten.</h2>
          <p className="lede">From the two people who build Rejectly.</p>
        </div>
        <div className="lgrid">
          <div className="margin" id="margin" aria-hidden="true">
            {NOTES.map((n) => (
              <div className="pc" data-to={n.to} key={n.to}>
                <b>{n.b}</b>
                {n.s}
              </div>
            ))}
          </div>
          <article className="letter" id="letter">
            <div className="from">
              <span>Rejectly, Bulbul Labs LLC</span>
              <span>hello@rejectly.pro</span>
            </div>
            <p>Dear applicant,</p>
            <p>
              We applied for jobs, and so did our friends. Resume after resume went out. Most came back with nothing at all; the rest with the same polite no, a
              few days later. No one could tell us why.
            </p>
            <p id="l2">
              Part of the answer, we learned, is that before a person reads your resume, an applicant tracking system turns it into text. If that text comes out
              wrong, a person may never see what you did.
            </p>
            <p className="inl pc">
              <b>{NOTES[0].b}</b>
              {NOTES[0].s}
            </p>
            <p id="l3">
              Rejectly is the tool we wished we’d had. It shows you the text an ATS pulls from your resume, checks it, and helps you rewrite it for the job you
              want, without making anything up.
            </p>
            <p className="inl pc">
              <b>{NOTES[1].b}</b>
              {NOTES[1].s}
            </p>
            <p id="l4">
              We’re a small, independent team. We build Rejectly ourselves, from the scoring rules to the words on this page. When you write to us, we read it.
            </p>
            <p className="inl pc">
              <b>{NOTES[2].b}</b>
              {NOTES[2].s}
            </p>
            <div className="sig">
              Ege &amp; Alptekin<small>Rejectly</small>
            </div>
          </article>
        </div>
      </section>

      <section className="end wrap">
        <p>
          Rejectly is made by Bulbul Labs LLC. Write to <a href="mailto:hello@rejectly.pro"><b>hello@rejectly.pro</b></a>.
        </p>
      </section>
      <Foot />
    </AboutRoot>
  );
}
