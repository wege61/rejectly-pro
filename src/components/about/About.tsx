"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { PublicFoot, PublicShell, useScanFile } from "@/components/public/Public";

/*
 * /about: where the name comes from. Four polite rejections land on the desk (generic lines,
 * no company, no person), the red pen strikes them and writes "why?" in the margin. Below,
 * the founders' letter on our letterhead, with three promises pencilled beside the lines
 * that make them.
 */

const SLIPS = [
  { r: -4, x: 520, y: 30, d: "Mar 3", t: "Thank you for your interest in the position. After careful consideration, we have decided to move forward with other candidates.", ln: [100, 60] },
  { r: 3, x: 640, y: 120, d: "Mar 11", t: "We received a large number of qualified applications, and unfortunately we will not be moving forward with yours at this time.", ln: [80] },
  { r: -1.5, x: 560, y: 230, d: "Mar 19", t: "Your application was not selected for further consideration. We wish you the best of luck in your search.", ln: [100] },
  { r: 5, x: 700, y: 310, d: "Apr 2", t: "Unfortunately, we have decided not to proceed. We will keep your resume on file.", ln: [50] },
];

const NOTES = [
  { to: "ab-ats", b: "Code where it can be.", s: "The scan is 19 rules: same file, same answers." },
  { to: "ab-made", b: "Nothing invented.", s: "Every number on your resume is one you gave us." },
  { to: "ab-read", b: "A person reads it.", s: "hello@rejectly.pro goes to us, not a bot." },
];

interface Thread {
  d: string;
  cx: number;
  cy: number;
}

export function About() {
  const scan = useScanFile();
  const [struck, setStruck] = useState(0);
  const [why, setWhy] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const lt = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);

  // The pen goes through the slips once they've landed.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStruck(SLIPS.length);
      setWhy(true);
      return;
    }
    const ts = SLIPS.map((_, i) => setTimeout(() => setStruck(i + 1), 900 + i * 220));
    ts.push(setTimeout(() => setWhy(true), 900 + SLIPS.length * 220 + 250));
    return () => ts.forEach(clearTimeout);
  }, []);

  // Pencil notes beside the lines they promise, threaded to them.
  const layout = useCallback(() => {
    const box = lt.current;
    const col = notes.current;
    if (!box || !col) return;
    if (!window.matchMedia("(min-width: 1000px)").matches) {
      setThreads([]);
      return;
    }
    const bb = box.getBoundingClientRect();
    const top0 = col.getBoundingClientRect().top;
    const intro = box.querySelector(".ab-mg p")?.getBoundingClientRect();
    let last = intro ? intro.bottom - top0 + 36 : 0;
    const out: Thread[] = [];
    Array.from(col.children as HTMLCollectionOf<HTMLElement>).forEach((n) => {
      const t = box.querySelector<HTMLElement>(`[data-t="${n.dataset.to}"]`);
      if (!t) return;
      const tr = t.getBoundingClientRect();
      const y = Math.max(tr.top - top0 - 6, last);
      n.style.top = `${y}px`;
      last = y + n.offsetHeight + 22;
      const b = n.querySelector("b");
      if (!b) return;
      const range = document.createRange();
      range.selectNodeContents(b);
      const L = range.getClientRects()[0];
      if (!L) return;
      const x1 = L.right - bb.left + 12;
      const y1 = L.top - bb.top + L.height / 2;
      const x2 = tr.left - bb.left - 8;
      const y2 = tr.top - bb.top + 11;
      const k = (x2 - x1) * 0.5;
      out.push({ d: `M${x1} ${y1} C${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`, cx: x2, cy: y2 });
    });
    setThreads(out);
  }, []);

  useEffect(() => {
    const t = setTimeout(layout, 300);
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(layout);
    };
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(layout).catch(() => {});
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [layout]);

  const pill = (
    <div className="pb-pane">
      <span className="pb-tx pb-hide-p">
        <b>Write to us.</b>
        <small>hello@rejectly.pro. We read every message.</small>
      </span>
      <Link className="pb-btn two" href={ROUTES.PUBLIC.CONTACT}>
        Contact
      </Link>
      <button className="pb-btn" type="button" onClick={scan.pick}>
        Scan free
      </button>
    </div>
  );

  return (
    <PublicShell current="about" pill={pill} onDrop={scan.drop}>
      {scan.field}
      <Root>
        <div className="ab-pg">
          <section className="ab-pile" aria-labelledby="ab-h">
            <h1 id="ab-h">
              Every no was polite. None of them said <em className="red">why.</em>
            </h1>
            <p className="s">
              So we built the thing that does. Rejectly shows you what an applicant tracking system reads in your resume, and what to fix
              before you send it.
            </p>
            <div className="ab-slips" aria-hidden="true">
              {SLIPS.map((s, i) => (
                <div
                  key={s.d}
                  className={`ab-slip ${i < struck ? "x" : ""}`}
                  style={{ ["--r" as string]: `${s.r}deg`, ["--x" as string]: `${s.x}px`, ["--y" as string]: `${s.y}px`, animationDelay: `${i * 0.12}s` }}
                >
                  <div className="from">
                    <b>Re: Your application</b>
                    <span>{s.d}</span>
                  </div>
                  <p>{s.t}</p>
                  {s.ln.map((w, k) => (
                    <div key={k} className="ln" style={{ width: `${w}%` }} />
                  ))}
                </div>
              ))}
              <div className={`ab-why ${why ? "on" : ""}`}>
                why?
                <svg viewBox="0 0 140 86">
                  <path pathLength={1} d="M92 10 C 52 0, 10 14, 8 42 C 6 70, 60 82, 100 72 C 132 64, 136 30, 112 16 C 100 9, 84 8, 70 10" />
                </svg>
              </div>
            </div>
          </section>

          <section className="ab-lt" ref={lt} aria-labelledby="ab-l">
            <div className="ab-mg">
              <h2 id="ab-l">A letter that says why.</h2>
              <p>The one we wished we&apos;d gotten. From the two people who build Rejectly.</p>
              <div className="ab-notes" ref={notes}>
                {NOTES.map((n) => (
                  <div key={n.to} className="ab-n" data-to={n.to}>
                    <b>{n.b}</b>
                    {n.s}
                  </div>
                ))}
              </div>
            </div>
            <article className="sheet ab-letter">
              <div className="lh">
                <b>
                  Rejectly<i aria-hidden="true" />
                </b>
                <span>Bulbul Labs LLC</span>
              </div>
              <p>Dear applicant,</p>
              <p>
                We applied for jobs, and so did our friends. Resume after resume went out. Most came back with nothing at all; the rest with
                the same polite no, a few days later. No one could tell us why.
              </p>
              <p>
                Part of the answer, we learned, is that before a person reads your resume,{" "}
                <span data-t="ab-ats">an applicant tracking system turns it into text.</span> If that text comes out wrong, a person may never
                see what you did.
              </p>
              <Inl n={0} />
              <p>
                Rejectly is the tool we wished we&apos;d had. It shows you the text an ATS pulls from your resume, checks it, and helps you
                rewrite it for the job you want, <span data-t="ab-made">without making anything up.</span>
              </p>
              <Inl n={1} />
              <p>
                We&apos;re a small, independent team. We build Rejectly ourselves, from the scoring rules to the words on this page.{" "}
                <span data-t="ab-read">When you write to us, we read it.</span>
              </p>
              <Inl n={2} />
              <div className="sig">
                <b>Ege &amp; Alptekin</b>
                Rejectly
              </div>
            </article>
            <svg className="threads" aria-hidden="true">
              {threads.map((t, i) => (
                <g key={i}>
                  <path className="draw" pathLength={1} d={t.d} />
                  <circle cx={t.cx} cy={t.cy} r={2.2} />
                </g>
              ))}
            </svg>
          </section>

          <div className="ab-co">
            <span>
              <b>Rejectly</b> is made by Bulbul Labs LLC.
            </span>
            <a href="mailto:hello@rejectly.pro">hello@rejectly.pro</a>
            <span>Free scan, no account.</span>
          </div>
        </div>
        <div className="ab-foot">
          <PublicFoot />
        </div>
      </Root>
    </PublicShell>
  );
}

/** On narrow screens the margin notes sit under their paragraph. */
function Inl({ n }: { n: number }) {
  const x = NOTES[n];
  return (
    <span className="ab-inl" aria-hidden="true">
      {x.b} {x.s}
    </span>
  );
}

const Root = styled.div`
& .ab-pg { max-width: 1120px; margin: 0 auto; padding: 110px 40px 80px; }

/* the pile */
& .ab-pile { position: relative; height: 560px; }
& .ab-pile h1 { position: absolute; z-index: 5; left: 0; top: 40px; margin: 0; max-width: 470px; font: 700 62px/1.02 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
& .ab-pile p.s { position: absolute; z-index: 5; left: 0; top: 330px; max-width: 400px; font-size: 18px; line-height: 1.55; color: var(--ink-2); }
& .ab-slip {
  position: absolute;
  left: var(--x);
  top: var(--y);
  width: 380px;
  padding: 22px 26px 24px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .08), 0 14px 30px -16px rgba(0, 0, 0, .35);
  font: 400 13.5px/1.6 var(--doc);
  color: #333;
  transform: rotate(var(--r));
  animation: ab-drop .6s var(--ease) both;
}
@keyframes ab-drop { from { opacity: 0; transform: translateY(-30px) rotate(var(--r)); } }
& .ab-slip .from { display: flex; justify-content: space-between; margin-bottom: 10px; font: 500 11.5px var(--ui); color: #999; }
& .ab-slip .from b { color: #555; font-weight: 600; }
& .ab-slip p { margin: 0 0 8px; transition: color .4s; }
& .ab-slip.x p { text-decoration: line-through; text-decoration-color: rgba(224, 53, 43, .85); text-decoration-thickness: 2px; color: #888; }
& .ab-slip .ln { height: 7px; margin: 7px 0; border-radius: 3px; background: #EEE; }
& .ab-why { position: absolute; z-index: 6; right: 30px; top: 410px; font: 400 34px/1 var(--ui); color: var(--pen); opacity: 0; transform: rotate(-6deg); transition: opacity .4s; }
& .ab-why.on { opacity: 1; }
& .ab-why svg { position: absolute; left: -26px; top: -24px; width: 140px; height: 86px; overflow: visible; }
& .ab-why svg path { fill: none; stroke: var(--pen); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
& .ab-why.on svg path { animation: ab-draw .7s .15s cubic-bezier(.5, 0, .3, 1) forwards; }
@keyframes ab-draw { to { stroke-dashoffset: 0; } }

/* the letter */
& .ab-lt { position: relative; display: grid; grid-template-columns: 300px 620px; justify-content: space-between; gap: 60px; margin-top: 120px; }
& .ab-mg h2 { margin: 0; font: 700 36px/1.08 var(--ui); letter-spacing: -.03em; }
& .ab-mg p { margin: 14px 0 0; font-size: 16px; line-height: 1.55; color: var(--ink-3); }
& .ab-notes { position: absolute; left: 0; top: 0; width: 280px; }
& .ab-n { position: absolute; left: 0; max-width: 280px; font: 400 14.5px/1.42 var(--ui); color: var(--ink-2); }
& .ab-n b { display: block; color: var(--ink); font-weight: 600; }
& .ab-letter { font: 400 15.5px/1.7 var(--doc); padding: 80px 72px 70px; }
& .ab-letter .lh { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 14px; margin-bottom: 30px; border-bottom: 1.5px solid #111; }
& .ab-letter .lh b { font: 700 20px var(--ui); letter-spacing: -.02em; color: #111; }
& .ab-letter .lh b i { display: inline-block; width: 7px; height: 7px; margin-left: 2px; border-radius: 50%; background: var(--hl-ink, #2F7BFF); }
& .ab-letter .lh span { font: 400 13px var(--ui); color: #777; }
& .ab-letter p { margin: 0 0 16px; }
& .ab-inl { display: none; }
& .sig { margin-top: 26px; font: 400 15.5px var(--doc); }
& .sig b { display: block; margin-bottom: 2px; font: italic 400 28px/1.2 "Snell Roundhand", "Bradley Hand", "Segoe Script", cursive; color: #1d2b4f; }
& .ab-co { display: flex; flex-wrap: wrap; gap: 10px 30px; margin-top: 70px; font-size: 14px; color: var(--ink-3); }
& .ab-co b { color: var(--ink); font-weight: 600; }
& .ab-co a { color: var(--ink-2); }
& .ab-foot { max-width: 1120px; margin: 0 auto; padding: 0 40px 200px; }

/* narrow */
@media (max-width: 999px) {
  & .ab-pg { max-width: 640px; padding: 96px 22px 60px; }
  & .ab-pile { height: auto; }
  & .ab-pile h1, & .ab-pile p.s { position: static; }
  & .ab-pile h1 { font-size: 44px; }
  & .ab-pile p.s { margin-top: 16px; }
  & .ab-slips { position: relative; height: 380px; margin-top: 30px; }
  & .ab-slip { left: 0; top: calc(var(--y) * .75); width: min(400px, 86%); }
  & .ab-why { right: 10px; top: 290px; }
  & .ab-lt { grid-template-columns: minmax(0, 1fr); gap: 24px; margin-top: 70px; }
  & .ab-notes, & .threads { display: none; }
  & .ab-inl { display: block; margin: -8px 0 14px -14px; padding: 1px 0 1px 12px; border-left: 2px solid var(--pencil); font: 500 13px/1.4 var(--ui); color: var(--ink-2); }
  & .ab-foot { padding: 0 22px 190px; max-width: 640px; }
}
@media (max-width: 560px) {
  & .ab-pg { padding: 96px 16px 50px; }
  & .ab-pile h1 { font-size: 37px; }
  & .ab-slips { height: 330px; }
  & .ab-slip { width: 300px; max-width: 90%; font-size: 12.5px; top: calc(var(--y) * .7); }
  & .ab-why { top: 250px; }
  & .ab-letter { padding: 40px 24px; font-size: 14px; }
  & .ab-foot { padding: 0 16px 190px; }
}
@media (prefers-reduced-motion: reduce) {
  & .ab-slip { animation: none; }
  & .ab-why.on svg path { animation: none; stroke-dashoffset: 0; }
}
`;
