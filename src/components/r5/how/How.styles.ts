import styled from "styled-components";
import { Shell } from "../Shell";

export const HowRoot = styled(Shell)`
.top { padding: 22vh 0 10vh; }
.top .lede { max-width: 620px; }

/* the nineteen checks: one page, a pencil number per check, the points adding up */
.ck .stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: 56px; max-width: 1200px; height: 100%; margin: 0 auto; padding: 84px 32px 110px; }
.pgw { position: relative; justify-self: end; }
.pg { position: absolute; left: 0; top: 0; width: 640px; height: 828px; transform-origin: 0 0; background: #fff; box-shadow: var(--sheet-sh); padding: 44px 54px; font: 400 11.6px/1.5 var(--doc); color: #1b1c1f; }
.pg h3 { margin: 0; font-size: 26px; }
.pg .ct { margin-top: 4px; color: #444; }
.pg h4 { margin: 18px 0 6px; padding-bottom: 2px; border-bottom: .8px solid #1b1c1f; font-size: 11.6px; text-transform: uppercase; letter-spacing: .04em; }
.pg .rw { display: flex; justify-content: space-between; font-weight: 700; }
.pg .rw span { font-weight: 400; }
.pg .sb { color: #444; }
.pg ul { margin: 3px 0 8px; padding-left: 15px; }
.pg li { margin: 2px 0; }
.pg p { margin: 0; }
.pg svg.mk { z-index: 3; }
.pg svg text { font: 700 19px var(--hand); fill: #5B5F67; }

.side { position: relative; align-self: stretch; display: flex; flex-direction: column; justify-content: center; }
.grp { font-size: 15px; color: var(--ink-3); }
.grp b { color: var(--ink); font-weight: 600; }
.now { margin-top: 10px; min-height: 2.3em; font: 700 clamp(30px, 3.4vw, 50px)/1.05 var(--ui); letter-spacing: -.035em; }
.now small { display: block; margin-top: 12px; font: 400 18px/1.45 var(--ui); letter-spacing: 0; color: var(--ink-2); }
.tot { margin-top: 34px; display: flex; align-items: baseline; gap: 14px; }
.tot b { font: 700 clamp(64px, 7vw, 108px)/.9 var(--ui); letter-spacing: -.05em; font-variant-numeric: tabular-nums; }
.tot span { font-size: 17px; color: var(--ink-3); }
.lst { margin: 26px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(19, 1fr); gap: 4px; max-width: 420px; }
.lst li { height: 4px; border-radius: 2px; background: rgba(13,14,16,.1); transition: background .3s; }
.lst li.on { background: var(--ink); }

/* matching: the posting is type, the resume is paper */
.qt { padding: 22vh 0 8vh; }
.qgrid { margin-top: 9vh; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 72px; align-items: start; position: relative; }
.post small, .res small { display: block; margin-bottom: 14px; font-size: 15px; color: var(--ink-3); }
.post p { margin: 0 0 18px; font: 600 clamp(22px, 2.2vw, 30px)/1.25 var(--ui); letter-spacing: -.02em; color: rgba(13,14,16,.3); }
.post p.on { color: var(--ink); }
.res .strip { position: relative; margin-bottom: 14px; padding: 14px 18px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 14px 30px -20px rgba(30,25,15,.4); font: 400 15px/1.5 var(--doc); }
.res .strip.sum { color: #555; }
.res .pc { margin: 4px 0 18px 18px; max-width: 300px; }
svg.wires { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
svg.wires path { fill: none; stroke: var(--hl-ink); stroke-width: 1.4; opacity: .6; }
.rules3 { margin-top: 12vh; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; }
.rules3 b { display: block; font: 700 22px/1.2 var(--ui); letter-spacing: -.02em; }
.rules3 span { display: block; margin-top: 8px; color: var(--ink-2); }

/* who does what: a black band */
.who { padding: 26vh 0 28vh; margin-top: 14vh; }
.who .lede { max-width: 640px; }
.steps { margin-top: 10vh; }
.st { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 32px; align-items: baseline; padding: 3.2vh 0; border-top: 1px solid rgba(255,255,255,.12); }
.st b { font: 700 clamp(34px, 5vw, 76px)/1 var(--ui); letter-spacing: -.045em; }
.st em { display: block; font: 700 clamp(22px, 2.2vw, 30px)/1.15 var(--ui); font-style: normal; letter-spacing: -.02em; color: #fff; }
.st span { display: block; margin-top: 8px; font-size: 17px; line-height: 1.5; color: #A3A6AD; }
.st.you b, .st.you em { color: var(--hl); }

@media (max-width: 999px) {
  .ck .stage { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; gap: 20px; padding: 76px 22px 104px; }
  .pgw { justify-self: center; }
  .side { justify-content: flex-start; }
  .now { font-size: 26px; min-height: 0; } .now small { font-size: 16px; margin-top: 8px; }
  .tot { margin-top: 14px; } .tot b { font-size: 54px; }
  .lst { margin-top: 14px; }
  .qgrid { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  svg.wires { display: none; }
  .rules3 { grid-template-columns: minmax(0, 1fr); gap: 26px; }
  .st { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}
`;
