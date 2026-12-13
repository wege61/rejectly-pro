import styled from "styled-components";
import { Shell } from "../Shell";
import { mayaCss } from "../maya";

export const AtsRoot = styled(Shell)`
${mayaCss}
/* the glass: what an ATS reads, under it. Scrolling moves it down the page; so does your finger. */
.gl .stage { height: 100%; max-width: 1240px; margin: 0 auto; padding: 84px 32px 110px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 56px; align-items: center; }
.gl .lede { max-width: 440px; }
.sh { position: relative; touch-action: pan-y; cursor: grab; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.sh2 { -webkit-user-select: none; user-select: none; }
.sh:active { cursor: grabbing; }
.gl .pg, .back .pg { position: absolute; left: 0; top: 0; width: 640px; height: 828px; transform-origin: 0 0; background: #fff; box-shadow: var(--sheet-sh); overflow: hidden; }
.gl .pg .x { background: #fff; clip-path: circle(var(--r, 120px) at var(--lx, 50%) var(--ly, 20%)); }
.gl .lens { position: absolute; left: 0; top: 0; width: 240px; height: 240px; margin: -120px 0 0 -120px; border-radius: 50%; pointer-events: none; box-shadow: 0 0 0 1px rgba(255,255,255,.9), 0 0 0 2px rgba(13,14,16,.14), 0 18px 40px -12px rgba(0,0,0,.35), inset 0 0 0 6px rgba(255,255,255,.35), inset 0 -18px 30px -18px rgba(47,123,255,.18); will-change: transform; }
.gl .lens::after { content: ""; position: absolute; left: 18%; top: 9%; width: 34%; height: 14%; border-radius: 50%; background: linear-gradient(rgba(255,255,255,.7), rgba(255,255,255,0)); transform: rotate(-24deg); }
.gl .knob { position: absolute; right: -6px; bottom: 6px; width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,.9); box-shadow: 0 2px 8px rgba(0,0,0,.25); display: none; }

/* now yours */
.yours { padding: 16vh 0 10vh; text-align: center; }
.yours .slot { width: min(480px, 84vw); aspect-ratio: 640 / 828; margin: 6vh auto 0; border: 2px dashed rgba(13,14,16,.22); border-radius: 4px; display: grid; place-content: center; gap: 10px; padding: 24px; transition: border-color .2s, background .2s; }
.yours .slot b { font: 700 28px/1.15 var(--ui); letter-spacing: -.02em; }
.yours .slot span { color: var(--ink-3); }
.yours .slot .btn { justify-self: center; margin-top: 12px; }
&.over .yours .slot { border-color: var(--hl-ink); background: rgba(47,123,255,.05); }

/* what comes back: the pen on the page */
.back { padding: 12vh 0 6vh; }
.bgrid { margin-top: 8vh; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 40px; align-items: start; }
.bgrid .sh2 { position: relative; }
.col { position: relative; }
.col .pn { position: absolute; width: 100%; }
.col.l .pn { text-align: right; }
.grade { position: absolute; right: 22px; top: 18px; font: 700 40px/1 var(--ui); letter-spacing: -.04em; color: var(--pen); padding: 6px 10px; }
.facts { padding: 10vh 0 12vh; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 44px; }
.facts b { display: block; font: 700 clamp(26px, 2.8vw, 40px)/1.05 var(--ui); letter-spacing: -.035em; }
.facts span { display: block; margin-top: 10px; color: var(--ink-2); }

@media (max-width: 999px) {
  .gl .stage { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; gap: 18px; padding: 76px 22px 100px; align-items: start; justify-items: center; text-align: center; }
  .gl .h1 { font-size: 50px; } .gl .lede { margin-left: auto; margin-right: auto; font-size: 17px; margin-top: 10px; }
  .gl .knob { display: block; }
  .bgrid { grid-template-columns: minmax(0, 1fr); }
  .col { display: none; }
  .bgrid .sh2 { justify-self: center; }
  .list { display: block !important; }
  .facts { grid-template-columns: minmax(0, 1fr); gap: 28px; }
}
.list { display: none; margin: 18px 0 0; padding: 0; list-style: none; }
.list li { margin: 0 0 10px; }
.yours .alt { margin-top: 18px; font-size: 15px; color: var(--ink-3); }
.yours .alt button { padding: 0; border: 0; background: none; font: inherit; color: var(--ink); text-decoration: underline; text-decoration-color: rgba(13,14,16,.3); text-underline-offset: 3px; cursor: pointer; }
.qa { padding: 4vh 0 12vh; }
.qa dl { margin: 6vh 0 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 34px 56px; }
.qa dt { font: 700 22px/1.25 var(--ui); letter-spacing: -.02em; }
.qa dd { margin: 10px 0 0; color: var(--ink-2); }
@media (max-width: 999px) { .qa dl { grid-template-columns: minmax(0, 1fr); gap: 26px; } }
.err { margin-top: 14px; color: var(--pen); }

/* the result: the grade circled in pen, threads from each note to its line */
.ac-grade .gr { position: relative; display: grid; place-items: center; width: 84px; height: 66px; color: var(--pen); }
.ac-grade .gr.ok { color: var(--pass); }
.ac-grade .gr svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; overflow: visible; }
.ac-grade .gr svg path { stroke-dasharray: 1; animation: k-draw .8s .1s cubic-bezier(.5,0,.3,1) both; }
.ac-grade .gr b { font: 600 28px var(--ui); }
@keyframes k-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.threads { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 3; }
.threads path { fill: none; stroke: var(--pen); stroke-width: 1; opacity: .5; stroke-linecap: round; }
.threads circle { fill: var(--pen); opacity: .6; }
.threads path.draw { stroke-dasharray: 1; animation: k-draw .7s var(--ease) both; }
.rn { font-family: var(--ui); }
#pill .row { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
#pill .ac-err { color: var(--pen); }
#pill .ac-price { margin-left: 4px; opacity: .7; font-variant-numeric: tabular-nums; }
#pill .fixp { display: grid; gap: 10px; width: 100%; padding: 8px 4px 2px; }
#pill .fixp p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--ink-2); }
#pill .fixp p b { color: var(--ink); }
#pill .row2 { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
#pill .row2 small { flex: 1; font-size: 13px; color: var(--ink-3); }
#pill:has(.fixp) { border-radius: 26px; padding: 14px 14px 12px 20px; }
@media (max-width: 560px) {
  #pill .ac-long { display: none; }
  #pill .fixp p { font-size: 13.5px; }
  #pill .row2 small { flex-basis: 100%; }
}
`;
