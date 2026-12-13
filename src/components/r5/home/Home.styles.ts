import styled from "styled-components";
import { Shell } from "../Shell";

/*
 * Homepage, round 5. One object, one scroll.
 * Scrolling IS the scan: Maya's resume rises off the desk, a line of light reads it
 * top to bottom, a red 54 is drawn, the pen marks it, a job rewrites it.
 */
export const HomeRoot = styled(Shell)`
/* ---------- the stage: everything above the black band happens here ---------- */
#run { position: relative; }
.stage { position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; }

/* hero type: behind the sheet, slower than it */
.hero { position: absolute; left: 0; right: 0; top: 0; text-align: center; pointer-events: none; will-change: transform, opacity; }
.hero .a { margin: 0; font: 600 clamp(20px, 2.3vw, 30px)/1.2 var(--ui); letter-spacing: -.02em; color: var(--ink-2); }
.hero .b { margin: .06em 0 0; font: 700 clamp(60px, 12.5vw, 196px)/.92 var(--ui); letter-spacing: -.055em; color: var(--ink); white-space: nowrap; }

/* the sheet: 640 × 828, scaled to the stage */
.sw { position: absolute; left: 0; top: 0; width: 640px; height: 828px; transform-origin: 50% 50%; will-change: transform; }
.sheet { position: absolute; inset: 0; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 40px 80px -40px rgba(30,25,15,.55); overflow: hidden; }
.shadow { position: absolute; left: 0; top: 0; height: 60px; border-radius: 50%; background: radial-gradient(closest-side, rgba(30,25,15,.28), transparent); filter: blur(8px); will-change: transform, opacity; }
.ly { position: absolute; inset: 0; }

/* layer: what Maya made */
.d { display: grid; grid-template-columns: 206px 1fr; font: 400 11.2px/1.55 "Avenir Next", "Helvetica Neue", Arial, sans-serif; color: #2b2b33; }
.d .sd { padding: 44px 22px; color: #ece8f4; background: #3b2c5a; }
.d h5 { margin: 20px 0 7px; font-size: 9.5px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #f5c451; }
.d .sd h5:first-child { margin-top: 0; }
.d .ic { display: grid; grid-template-columns: 14px 1fr; gap: 7px; align-items: center; margin: 4px 0; }
.d .ic i { width: 11px; height: 11px; border-radius: 50%; background: #f5c451; }
.d table { border-collapse: collapse; width: 100%; }
.d td { padding: 5px 6px; border: 1px solid rgba(255,255,255,.22); }
.d .bars div { margin: 6px 0; }
.d .bars s { display: block; height: 5px; margin-top: 3px; border-radius: 3px; text-decoration: none; background: linear-gradient(90deg, #f5c451 var(--w), rgba(255,255,255,.18) var(--w)); }
.d .mn { padding: 42px 30px; }
.d .mn h3 { margin: 0; font-size: 31px; font-weight: 700; letter-spacing: -.01em; color: #3b2c5a; }
.d .mn .rtg { margin-top: 3px; font-size: 10px; letter-spacing: .32em; text-transform: uppercase; color: #e0a82e; }
.d .mn h5 { display: flex; align-items: center; gap: 8px; color: #3b2c5a; }
.d .mn h5::after { content: ""; flex: 1; height: 1.5px; background: #e0a82e; }
.d .mn ul { margin: 3px 0 6px; padding-left: 15px; }
.d .mn b { color: #3b2c5a; }
.d .mn p { margin: 0; }
.d .dt { color: #999; }

/* layer: what an ATS reads */
.x { padding: 44px 46px; font: 400 12.4px/1.75 var(--print); color: #26282c; }
.x .k { display: block; margin-bottom: 14px; font: 500 12px var(--ui); color: var(--ink-3); }
.x u { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.2px; text-underline-offset: 4px; text-decoration-skip-ink: none; }

/* layer: the page, rewritten for the job */
.f { padding: 42px 50px; font: 400 11.3px/1.5 "Helvetica Neue", Helvetica, Arial, sans-serif; color: #1b1c1f; }
.f h3 { margin: 0; font-size: 24px; font-weight: 700; }
.f .ct { margin-top: 3px; color: #444; }
.f h4 { margin: 15px 0 5px; padding-bottom: 2px; border-bottom: .8px solid #1b1c1f; font-size: 11.3px; text-transform: uppercase; letter-spacing: .04em; }
.f .rw { display: flex; justify-content: space-between; font-weight: 700; }
.f .rw span { font-weight: 400; }
.f .sb { color: #444; }
.f ul { margin: 3px 0 6px; padding-left: 14px; }
.f li { margin: 2px 0; }
.f p { margin: 0; }
.f mark { color: inherit; background: transparent; border-radius: 2px; box-shadow: 0 0 0 1.5px transparent; transition: background .35s, box-shadow .35s; }
.f mark.on { background: var(--hl); box-shadow: 0 0 0 1.5px var(--hl); }

/* the reading line */
.beam { position: absolute; left: -14px; right: -14px; top: 0; height: 3px; border-radius: 3px; background: #9cc2ff; box-shadow: 0 0 14px 5px rgba(47,123,255,.32), 0 0 70px 26px rgba(47,123,255,.12); opacity: 0; will-change: transform, opacity; }

/* grade slot on the sheet */
.gslot { position: absolute; right: 26px; top: 24px; width: 86px; height: 70px; }

/* the verdict: a red number drawn as big as the screen, then put in the corner */
.big { position: absolute; left: 0; top: 0; width: 600px; height: 480px; display: grid; place-items: center; transform-origin: 0 0; pointer-events: none; will-change: transform, opacity; color: var(--pen); }
.big b { position: relative; font: 700 300px/1 var(--ui); letter-spacing: -.06em; font-variant-numeric: tabular-nums; }
.big svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.big path { fill: none; stroke: currentColor; stroke-width: 9; stroke-linecap: round; }
.big.ok { color: var(--pass); }
.vtx { position: absolute; left: 0; right: 0; text-align: center; pointer-events: none; will-change: transform, opacity; opacity: 0; }
.vtx b { display: block; font: 700 clamp(26px, 3vw, 40px)/1.1 var(--ui); letter-spacing: -.03em; }
.vtx span { display: block; margin: 12px auto 0; max-width: 520px; padding: 0 24px; font-size: clamp(16px, 1.4vw, 19px); line-height: 1.5; color: var(--ink-2); }

/* captions beside the sheet */
.cap { position: absolute; width: 300px; pointer-events: none; will-change: transform, opacity; opacity: 0; }
.cap b { display: block; font: 700 clamp(24px, 2.4vw, 34px)/1.1 var(--ui); letter-spacing: -.03em; color: var(--ink); }
.cap span { display: block; margin-top: 10px; font-size: 17px; line-height: 1.5; color: var(--ink-2); }
.cap.l { text-align: right; }

/* pen notes */
.note { position: absolute; width: 250px; opacity: 0; will-change: transform, opacity; font: 400 18px/1.22 var(--hand); color: var(--pen-ink); }
.note b { display: block; font-weight: 700; font-size: 20px; color: var(--pen); }
.note.l { text-align: right; }
.pin { position: absolute; width: 22px; height: 22px; margin: -11px 0 0 -11px; display: grid; place-items: center; border-radius: 50%; font: 700 12px var(--ui); color: #fff; background: var(--pen); opacity: 0; }
svg.th { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
svg.th path { fill: none; stroke-width: 1.3; stroke-linecap: round; }
svg.th .red { stroke: var(--pen); }
svg.th .blue { stroke: var(--hl-ink); }

/* the job: a black band and its asks, as type */
.job { position: absolute; width: 420px; will-change: transform, opacity; opacity: 0; }
.band { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 16px 20px; border-radius: 14px; color: #fff; background: var(--ink); font: 600 17px var(--ui); }
.band span { font-weight: 400; font-size: 14px; color: rgba(255,255,255,.6); }
.asks { margin: 22px 0 0; padding: 0; list-style: none; }
.asks li { padding: 12px 0; border-top: 1px solid rgba(13,14,16,.1); font: 600 24px/1.25 var(--ui); letter-spacing: -.02em; color: rgba(13,14,16,.28); transition: color .3s; }
.asks li.on { color: var(--ink); }
.asks li em { font-style: normal; border-radius: 3px; transition: background .3s, box-shadow .3s; }
.asks li.on em { background: var(--hl); box-shadow: 0 0 0 2px var(--hl); }
.asks li.miss.on em { background: none; box-shadow: none; text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.5px; text-underline-offset: 6px; }
.asks li small { display: block; margin-top: 6px; font: 400 18px/1.25 var(--hand); letter-spacing: 0; color: var(--pen); opacity: 0; transition: opacity .3s; }
.asks li.on small { opacity: 1; }

/* ---------- the black band: what we won't do ---------- */
.rules { position: relative; background: var(--ink); color: #fff; padding: 30vh 8vw 34vh; overflow: hidden; }
.rules p { margin: 0 0 .25em; font: 700 clamp(40px, 5.8vw, 96px)/1.04 var(--ui); letter-spacing: -.05em; will-change: transform; }
.rules p .lie { color: #5D6068; }
.rules p.dim { color: #5D6068; }
.rules .fn { margin-top: 8vh; max-width: 460px; font: 400 17px/1.55 var(--ui); letter-spacing: 0; color: #9A9DA5; }

/* ---------- your turn ---------- */
.turn { position: relative; min-height: 150vh; padding: 22vh 20px 0; text-align: center; overflow: hidden; }
.turn h2 { margin: 0; font: 700 clamp(64px, 12vw, 190px)/.92 var(--ui); letter-spacing: -.055em; will-change: transform; }
.slot { position: relative; width: min(520px, 84vw); aspect-ratio: 640 / 828; margin: 7vh auto 0; border: 2px dashed rgba(13,14,16,.22); border-radius: 4px; display: grid; place-content: center; gap: 10px; padding: 24px; will-change: transform; transition: border-color .2s, background .2s; }
.slot b { font: 700 clamp(22px, 2.4vw, 30px)/1.15 var(--ui); letter-spacing: -.02em; }
.slot span { font-size: 16px; color: var(--ink-3); }
.slot .btn { justify-self: center; margin-top: 14px; }
&.over .slot { border-color: var(--hl-ink); background: rgba(47,123,255,.05); }
.turn .foot { max-width: 1100px; margin: 18vh auto 0; padding: 18px 0 140px; text-align: left; border-top: 1px solid rgba(13,14,16,.12); display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; color: var(--ink-3); text-align: left; }
.foot b { color: var(--ink); }

@media (max-width: 860px) {
  .note { width: auto; }
  .asks li { font-size: 19px; padding: 9px 0; }
  .asks li small { font-size: 13.5px; }
  .band { font-size: 15px; padding: 12px 16px; }
}
@media (max-width: 560px) {
  .rules { padding: 22vh 22px 26vh; }
}
`;
