"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { FAQ_TOPICS } from "@/components/faq/content";
import { clamp, out, rough } from "../kit";
import { Foot, PillText, Shell } from "../Shell";
import { EMAIL, Letter, letterCss, letterReady, Posted, sendLetter } from "../letter";

/*
 * /contact. A lined letter to us. As you write, the question we already answered is pinned
 * beside it with a pencil arrow, so you may not need to send it. Send, and the letter goes
 * into an envelope addressed by hand.
 */

const Root = styled(Shell)`
${letterCss}
.top { padding: 20vh 0 0; }
.grid { position: relative; margin-top: 8vh; display: grid; grid-template-columns: minmax(0, 700px) minmax(0, 1fr); gap: 64px; align-items: start; padding-bottom: 14vh; }
.side { position: relative; padding-top: 70px; }
.mx { opacity: 0; transform: translateY(10px); transition: opacity .35s, transform .45s var(--ease); }
.mx.on { opacity: 1; transform: none; }
.mx .pc { margin-bottom: 14px; }
.mx .card { padding: 22px 24px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 18px 36px -22px rgba(30,25,15,.4); }
.mx .card b { display: block; font: 700 30px/1 var(--ui); letter-spacing: -.035em; }
.mx .card span { display: block; margin-top: 10px; font-weight: 600; }
.mx .card p { margin: 6px 0 0; color: var(--ink-2); font-size: 16px; }
.mx .card a { display: inline-block; margin-top: 12px; font-size: 15px; color: var(--ink-3); }
.other { margin-top: 44px; font-size: 16px; color: var(--ink-3); }
.other b { color: var(--ink); font-weight: 600; }
.other a { color: var(--ink-2); }
svg.thr { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
svg.thr path { fill: none; stroke: var(--pencil); stroke-linecap: round; }
@media (max-width: 999px) {
  .grid { grid-template-columns: minmax(0, 1fr); gap: 30px; }
  .side { padding-top: 0; }
  .mx:not(.on) { display: none; }
  .mx .pc { display: none; }
  svg.thr { display: none; }
}
`;

const STOP = new Set("a an the i my me do does is it can how what will to of for on in and or you your be are was have has with this that please hi hello thanks".split(" "));
const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

export function Contact() {
  const all = useMemo(() => FAQ_TOPICS.flatMap((t) => t.items), []);
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const thr = useRef<SVGSVGElement>(null);

  // the answer this letter is most likely asking for: two or more of its words in one answer
  const ws = body.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));
  let best = -1, bn = 0;
  all.forEach((x, i) => {
    const t = `${x.question} ${x.answer}`.toLowerCase();
    const n = ws.filter((w) => t.includes(w)).length;
    if (n > bn) { bn = n; best = i; }
  });
  if (bn < 2) best = -1;
  const hit = best >= 0 ? all[best] : null;

  // a pencil arrow from "This might answer it" to the letter, drawn each time the card changes
  useEffect(() => {
    const g = grid.current, svg = thr.current;
    if (!g || !svg) return;
    let raf = 0;
    const draw = () => {
      svg.innerHTML = "";
      if (!hit || sent || window.innerWidth < 1000) return;
      const gr = g.getBoundingClientRect(), b = g.querySelector(".lbody")!.getBoundingClientRect(), c = g.querySelector(".mx .pc b")!.getBoundingClientRect();
      const x1 = c.left - gr.left - 10, y1 = c.top - gr.top + c.height / 2, x2 = b.right - gr.left + 14, y2 = b.top - gr.top + 22;
      svg.innerHTML = `<path stroke-width="1.8" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${rough.arrow(x1, y1, x2, y2, 6, 0.2)}"/>`;
      const p = svg.firstChild as SVGPathElement, t0 = performance.now();
      const step = () => {
        const a = clamp((performance.now() - t0 - 250) / 550, 0, 1);
        p.style.strokeDashoffset = String(1 - out(a));
        if (a < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    draw();
    window.addEventListener("resize", draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", draw);
    };
  }, [hit, sent]);

  const ready = letterReady(body, email);
  const send = async () => {
    if (!ready || sending) return;
    setSending(true);
    setErr("");
    const e = await sendLetter(body, email);
    setSending(false);
    if (e) return setErr(e);
    setSent(true);
    setTimeout(() => grid.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const pill = sent ? (
    <>
      <PillText k="sent" b="Sent." s="While you wait: see what an ATS reads in your resume." />
      <Link className="btn" href={ROUTES.PUBLIC.ATS_CHECK}>
        Scan free
      </Link>
    </>
  ) : (
    <>
      <PillText k={`c${ready}${err}`} b={`To ${EMAIL}`} s={err || (ready ? "Ready when you are." : "Write it, add your email, send.")} />
      <button className="btn" type="button" disabled={!ready || sending} onClick={send}>
        {sending ? "Sending…" : "Send"}
      </button>
    </>
  );

  return (
    <Root current="" pill={pill}>
      <section className="top wrap">
        <h1 className="h1">Write to us.</h1>
        <p className="lede">Rejectly is two people. Whatever you write here, one of us reads it.</p>
        <div className="grid" ref={grid}>
          {sent ? (
            <Posted body={body} email={email} />
          ) : (
            <>
              <div>
                <Letter body={body} email={email} onBody={setBody} onEmail={setEmail} />
                {err && (
                  <p className="lerr" role="alert">
                    {err}
                  </p>
                )}
              </div>
              <aside className="side">
                <div className={`mx ${hit ? "on" : ""}`} aria-live="polite">
                  {hit && (
                    <>
                      <div className="pc">
                        <b>This might answer it.</b>If it does, no need to send.
                      </div>
                      <div className="card">
                        <b>{dot(hit.short)}</b>
                        <span>{hit.question}</span>
                        <p>{hit.answer}</p>
                        <Link href={`${ROUTES.PUBLIC.FAQ}#${hit.id}`}>All {all.length} answers</Link>
                      </div>
                    </>
                  )}
                </div>
                <div className="other">
                  <b>
                    <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                  </b>{" "}
                  works too.
                  <br />
                  Billing questions are fastest from your <Link href={ROUTES.APP.BILLING}>billing page</Link>.
                </div>
              </aside>
              <svg className="thr" ref={thr} aria-hidden="true" />
            </>
          )}
        </div>
      </section>
      <Foot />
    </Root>
  );
}
