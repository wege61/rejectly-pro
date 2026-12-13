"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { clamp, out } from "../kit";
import { Foot, PillText, Shell, useKit } from "../Shell";

/*
 * The page that isn't there: a letter come back with its address struck out, and the case
 * notes pinned beside it on red string. Who took the page? Then where to go instead.
 */

const Root = styled(Shell)`
.nf { min-height: 100vh; max-width: 1140px; margin: 0 auto; padding: 15vh 32px 14vh; }
.board { position: relative; margin-top: 5vh; display: grid; grid-template-columns: minmax(0, 600px) 320px; gap: 56px 72px; align-items: start; }
.env { position: relative; padding: 36px 40px 64px; background: #F2EEE6; box-shadow: var(--sheet-sh); transform: rotate(-1.2deg); }
.env small { display: block; font-size: 13px; color: var(--ink-3); }
.env .ad { display: inline-block; max-width: 100%; margin-top: 10px; font: 400 clamp(18px, 2.2vw, 24px)/1.4 var(--ui); color: #3a3c41; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; vertical-align: top; }
.env .why { position: absolute; right: 34px; bottom: 22px; font: 700 24px/1 var(--hand); color: var(--pen); transform: rotate(-6deg); }
/* the case card: an index card, pinned, written over in pen and pencil */
.case { position: relative; margin-top: -26px; padding: 34px 26px 26px; background: #fff repeating-linear-gradient(transparent 0 29px, #ECEDEF 29px 30px) 0 64px / 100% calc(100% - 64px) no-repeat; box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 26px 46px -24px rgba(30,25,15,.45); transform: rotate(2.6deg); font: 400 19px/30px var(--hand); color: #5B5F67; }
.case::before { content: ""; position: absolute; left: 0; right: 0; top: 62px; height: 1.5px; background: rgba(224,53,43,.45); }
.pin { position: absolute; z-index: 3; left: 50%; top: -9px; width: 20px; height: 20px; margin-left: -10px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #ff7a70, var(--pen) 55%, #a8231b); box-shadow: 0 3px 5px rgba(0,0,0,.35); }
.case h2 { margin: 0 0 14px; font: 700 31px/1 var(--hand); color: var(--pen); transform: rotate(-2deg); white-space: nowrap; }
.case p { margin: 0; overflow-wrap: anywhere; }
.case b { font-weight: 700; color: #2A2C31; }
.case ul { margin: 0; padding: 0 0 0 4px; list-style: none; }
.case li::before { content: "– "; }
.case .v { margin-top: 6px; }
.case .v span { position: relative; margin-left: 10px; color: var(--pen); font-weight: 700; }
.lead { grid-column: 1; justify-self: end; width: 360px; margin: -10px 40px 0 0; transform: rotate(-2.2deg); }
.lead h2 { margin-bottom: 10px; }
.lead a { display: block; padding: 0 0 0 26px; position: relative; text-decoration: none; color: #2A2C31; }
.lead a::before { content: "→"; position: absolute; left: 0; color: var(--pen); }
.lead a b { font-weight: 700; }
.lead a span { display: block; color: #5B5F67; }
.lead a:hover b { text-decoration: underline; text-decoration-color: var(--pen); }
svg.str { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 2; }
svg.str path { fill: none; stroke: var(--pen); stroke-width: 1.6; stroke-linecap: round; }
svg.str circle { fill: var(--pen); }
@media (max-width: 999px) {
  .board { grid-template-columns: minmax(0, 1fr); gap: 48px; }
  .env { padding: 28px 22px 60px; }
  .env .ad { font-size: 15px; }
  .case { margin: 0 10px; max-width: 340px; justify-self: center; width: calc(100% - 20px); }
  .lead { justify-self: center; margin: 0 10px; width: calc(100% - 20px); max-width: 360px; }
}
`;

export function NotFound() {
  const pathname = usePathname() || "/";
  const [path, setPath] = useState(pathname);
  useEffect(() => setPath(window.location.pathname), []);

  const ref = useKit((kit, root) => {
    const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
    const t0 = performance.now();
    kit.mark($(".env .ad"), "strike", { w: 3, when: () => out(clamp((performance.now() - t0 - 700) / 600, 0, 1)) });
    kit.mark($("#nu"), "circle", { pad: 8, padY: 4, w: 2.2, when: () => out(clamp((performance.now() - t0 - 1500) / 600, 0, 1)) });
    // red string: from the struck-out address to the case card, and from the case card to where to go instead
    let raf = 0;
    kit.fit(() => {
      const board = $(".board"), str = $("svg.str") as unknown as SVGSVGElement;
      const bd = board.getBoundingClientRect(), wide = window.innerWidth >= 1000;
      const c = (el: Element, fx: number, fy: number) => {
        const r = el.getBoundingClientRect();
        return [r.left + r.width * fx - bd.left, r.top + r.height * fy - bd.top];
      };
      const [ax, ay] = wide ? c($(".env .ad"), 1, 0.5) : c($(".env .ad"), 0.4, 0.5);
      const [px, py] = c($("#pin"), 0.5, 0.5), [qx, qy] = c($("#pin2"), 0.5, 0.5);
      const [cx, cy] = wide ? c($("#case"), 0.2, 0.97) : c($("#case"), 0.5, 0.985);
      const sag = (x1: number, y1: number, x2: number, y2: number, d: number) => `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + d} ${x2} ${y2}`;
      str.innerHTML =
        `<path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${sag(px, py, ax - 6, ay, wide ? 70 : 40)}"/>` +
        `<path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${sag(cx, cy, qx, qy, wide ? 60 : 30)}"/>` +
        `<circle cx="${ax - 6}" cy="${ay}" r="3.5" opacity="0"/><circle cx="${cx}" cy="${cy}" r="3.5" opacity="0"/>`;
      const ps = str.querySelectorAll("path"), cs = str.querySelectorAll("circle");
      cancelAnimationFrame(raf);
      const go = () => {
        const t = performance.now() - t0;
        ps.forEach((p, i) => {
          const a = clamp((t - 1000 - i * 900) / 700, 0, 1);
          p.style.strokeDashoffset = String(1 - out(a));
          cs[i].setAttribute("opacity", a >= 1 ? "1" : "0");
        });
        if (t < 3200) raf = requestAnimationFrame(go);
      };
      raf = requestAnimationFrame(go);
    });
    return () => cancelAnimationFrame(raf);
  });

  const pill = (
    <>
      <PillText k="nf" b="Page not found." s="The scan is still free." />
      <Link className="btn" href={ROUTES.PUBLIC.ATS_CHECK}>
        Scan free
      </Link>
    </>
  );

  return (
    <Root current="" rootRef={ref} pill={pill}>
      <main className="nf">
        <h1 className="h2">Nothing at this address.</h1>
        <p className="lede">The page may have moved, or the link has a typo. It isn’t you.</p>
        <div className="board">
          <div className="env">
            <small>Addressed to</small>
            <span className="ad">rejectly.pro{path}</span>
            <span className="why" aria-hidden="true">
              moved?
            </span>
          </div>
          <aside className="case" id="case">
            <i className="pin" id="pin" aria-hidden="true" />
            <h2>NO SUCH PAGE?!?!</h2>
            <p>
              <b>Last seen:</b> {path}
            </p>
            <p>
              <b>Suspects:</b>
            </p>
            <ul>
              <li>moved to a new address</li>
              <li>renamed</li>
              <li>a typo in the link</li>
            </ul>
            <p className="v">
              <b>Whose fault:</b> <span id="nu">not yours.</span>
            </p>
          </aside>
          <nav className="case lead" aria-label="Where to go instead">
            <i className="pin" id="pin2" aria-hidden="true" />
            <h2>MAYBE GO TO:</h2>
            <Link href={ROUTES.PUBLIC.HOME}>
              <b>the home page</b>
              <span>what Rejectly does, in one scroll</span>
            </Link>
            <Link href={ROUTES.PUBLIC.ATS_CHECK}>
              <b>the free scan</b>
              <span>19 checks on your resume, no account</span>
            </Link>
            <Link href={ROUTES.PUBLIC.BLOG}>
              <b>the guides</b>
              <span>posts by what you’re stuck on</span>
            </Link>
          </nav>
          <svg className="str" aria-hidden="true" />
        </div>
      </main>
      <Foot />
    </Root>
  );
}
