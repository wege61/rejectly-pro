import styled from "styled-components";

/*
 * The public pages, round 5: the shared look.
 * - One typeface for reading: the system's. One hand for the pen (Kalam), only where a person
 *   would write on paper: a verdict, a margin note, a signature. Never on headlines, legal text
 *   or as decoration.
 * - Glass only for what floats over paper: the bar and the pill.
 * - Blue only for "match". Light only: the paper keeps its colours whatever the system theme.
 */
export const R5Root = styled.div`
& {
  --desk: #F3F3F0;
  --ink: #0D0E10;
  --ink-2: #4A4D55;
  --ink-3: #8A8E96;
  --line: rgba(13, 14, 16, .1);
  --pen: #E0352B;
  --pen-ink: #9A3A33;
  --pencil: #7D818A;
  --pass: #138A52;
  --hl: #CFE1FF;
  --hl-ink: #2F7BFF;
  --ui: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, "Segoe UI", sans-serif;
  --hand: var(--font-kalam), "Kalam", "Bradley Hand", "Segoe Print", cursive;
  --print: ui-monospace, "SF Mono", Menlo, monospace;
  --doc: "Helvetica Neue", Helvetica, Arial, sans-serif;
  --sheet-sh: 0 1px 2px rgba(0, 0, 0, .08), 0 40px 80px -40px rgba(30, 25, 15, .5);
  --ease: cubic-bezier(.2, .8, .2, 1);

  position: relative;
  min-height: 100vh;
  background: var(--desk);
  color: var(--ink);
  font: 17px/1.5 var(--ui);
  -webkit-font-smoothing: antialiased;
  color-scheme: light;
  overflow-x: clip;
}
& *, & *::before, & *::after { box-sizing: border-box; }
& button, & input, & textarea, & select { font-family: inherit; }
& a { color: inherit; }
& h1, & h2, & h3, & h4, & h5 { color: inherit; }
& :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

/* ---------- glass: bar and pill ---------- */
& .glass { background: rgba(255, 255, 255, .64); -webkit-backdrop-filter: blur(24px) saturate(1.8); backdrop-filter: blur(24px) saturate(1.8); box-shadow: 0 0 0 .5px rgba(13, 14, 16, .12), 0 10px 30px -14px rgba(0, 0, 0, .25); }

/* ---------- the bar ---------- */
& .bar { position: fixed; z-index: 40; top: 0; left: 0; right: 0; height: 64px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 20px; }
& .bar::before { content: ""; position: absolute; z-index: -1; left: 0; right: 0; top: 0; height: 88px; background: linear-gradient(var(--desk) 55%, rgba(243, 243, 240, 0)); opacity: 0; transition: opacity .3s; pointer-events: none; }
& .bar.scrolled:not(.dark)::before { opacity: 1; }
& .bar.clear::before { display: none; }
& .bar .mark { justify-self: start; font: 700 17px var(--ui); letter-spacing: -.02em; color: var(--ink); text-decoration: none; transition: color .3s; }
& .bar .mark i { display: inline-block; width: 6px; height: 6px; margin-left: 2px; border-radius: 50%; background: var(--hl-ink); }
& .index { display: flex; gap: 2px; padding: 4px; border-radius: 999px; transition: opacity .4s; }
& .index a { padding: 7px 14px; border-radius: 999px; font: 500 14px var(--ui); color: var(--ink-2); text-decoration: none; }
& .index a:hover { color: var(--ink); }
& .index a[aria-current] { color: var(--ink); font-weight: 600; background: rgba(255, 255, 255, .92); box-shadow: 0 1px 3px rgba(13, 14, 16, .14); }
& .rt { justify-self: end; display: flex; gap: 6px; align-items: center; }
& .rt a, & .rt button { padding: 9px 14px; border: 0; border-radius: 999px; background: none; font: 500 14px var(--ui); color: var(--ink); text-decoration: none; cursor: pointer; white-space: nowrap; transition: color .3s, background .3s; }
& .rt .cta { color: #fff; font-weight: 600; background: var(--ink); }
& .rt .menu { display: none; }
& .bar.dark .mark, & .bar.dark .rt .login { color: #fff; }
& .bar.dark .rt .cta { color: var(--ink); background: #fff; }
& .bar.bare .index { opacity: 0; pointer-events: none; }
& .sheetm { position: fixed; z-index: 41; top: 62px; right: 14px; width: 220px; padding: 8px; border-radius: 20px; display: grid; animation: k-pop .3s var(--ease) both; }
& .sheetm a { padding: 11px 14px; border-radius: 12px; font: 500 16px var(--ui); text-decoration: none; color: var(--ink); }
& .sheetm a[aria-current] { font-weight: 600; background: rgba(255, 255, 255, .85); }
@keyframes k-pop { from { opacity: 0; transform: translateY(-6px) scale(.97); } }

/* ---------- the pill ---------- */
& .pill { position: fixed; z-index: 40; left: 50%; bottom: max(22px, env(safe-area-inset-bottom)); width: min(580px, calc(100% - 28px)); padding: 8px 8px 8px 22px; border-radius: 30px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px; min-height: 64px; }
& .pill .tx { flex: 1; min-width: 0; font-size: 15px; line-height: 1.35; color: var(--ink-2); }
& .pill .tx b { display: block; color: var(--ink); font-weight: 600; }
& .pill .tx small { display: block; font-size: 13px; color: var(--ink-3); }
& .pill .swap { animation: k-swap .35s var(--ease) both; }
@keyframes k-swap { from { opacity: 0; transform: translateY(4px); } }
& .pill .bar2 { position: absolute; left: 26px; right: 26px; top: 0; height: 2.5px; border-radius: 2px; overflow: hidden; background: rgba(13, 14, 16, .07); }
& .pill .bar2 i { display: block; height: 100%; background: var(--ink); transform-origin: 0 0; transform: scaleX(var(--r, 0)); }
& .btn { flex: none; display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 22px; border: 0; border-radius: 999px; font: 600 15.5px var(--ui); color: #fff; background: var(--ink); cursor: pointer; white-space: nowrap; text-decoration: none; transition: transform .15s var(--ease); }
& .btn:active { transform: scale(.97); }
& .btn:disabled { opacity: .35; cursor: default; }
& .btn.two { color: var(--ink); background: rgba(255, 255, 255, .8); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .16); }
& .stp { display: flex; align-items: center; gap: 4px; flex: none; }
& .stp button { width: 42px; height: 42px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .8); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .16); font: 500 22px/1 var(--ui); color: var(--ink); cursor: pointer; }
& .stp button:disabled { opacity: .35; cursor: default; }
& .stp b { min-width: 70px; text-align: center; font: 600 16px/1.1 var(--ui); font-variant-numeric: tabular-nums; }
& .stp b small { display: block; font: 400 11.5px var(--ui); color: var(--ink-3); }

/* ---------- type ---------- */
& .wrap { max-width: 1200px; margin: 0 auto; padding-left: 32px !important; padding-right: 32px !important; }
& .h1 { margin: 0; font: 700 clamp(52px, 8.6vw, 136px)/.94 var(--ui); letter-spacing: -.055em; text-wrap: balance; }
& .h2 { margin: 0; font: 700 clamp(36px, 5.2vw, 76px)/1 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
& .h3 { margin: 0; font: 700 clamp(24px, 2.4vw, 34px)/1.12 var(--ui); letter-spacing: -.03em; }
& .lede { margin: 20px 0 0; max-width: 560px; font-size: clamp(18px, 1.55vw, 22px); line-height: 1.48; color: var(--ink-2); text-wrap: pretty; }
& .lede b { color: var(--ink); font-weight: 600; }
& .small { font-size: 14px; line-height: 1.5; color: var(--ink-3); }
& .ghost { color: rgba(13, 14, 16, .22); }

/* ---------- the pen: the only place the hand appears ---------- */
& .hand { font-family: var(--hand); font-weight: 400; letter-spacing: 0; }
& .hand b, & b.hand { font-weight: 700; }
& .pn { font: 400 19px/1.25 var(--hand); color: var(--pen); }
& .pn b { display: block; font-weight: 700; }
& .pn span { display: block; font-size: 17px; color: var(--pen-ink); }
& .pc { font: 400 18px/1.25 var(--hand); color: var(--pencil); }
& .pc b { display: block; font-weight: 700; color: #5B5F67; }
& svg.mk { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 5; }
& svg.mk path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
& svg.mk .pen { stroke: var(--pen); }
& svg.mk .pencil { stroke: var(--pencil); }
& svg.mk .ok { stroke: var(--pass); }
& svg.mk .blue { stroke: var(--hl-ink); }

/* ---------- paper ---------- */
& .sheet { position: relative; background: #fff; box-shadow: var(--sheet-sh); }
& mark, & .m { color: inherit; background: var(--hl); border-radius: 2px; box-shadow: 0 0 0 1.5px var(--hl); }

/* ---------- scenes ---------- */
& .scene { position: relative; }
& .stick { position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; }
& .ink { position: relative; background: var(--ink); color: #fff; overflow: hidden; }
& .ink .dim { color: #5D6068; }
& .ink .lede { color: #A3A6AD; }
& [data-k] { will-change: transform; }
& .rise { opacity: 0; transform: translateY(26px); transition: opacity .7s var(--ease), transform .9s var(--ease); }
& .rise.in { opacity: 1; transform: none; }

/* ---------- the foot: one line ---------- */
& .foot { max-width: 1200px; margin: 0 auto; padding: 18px 32px 150px; border-top: 1px solid rgba(13, 14, 16, .12); display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; color: var(--ink-3); }
& .foot b { color: var(--ink); }
& .foot a { text-decoration: none; }
& .foot a:hover { color: var(--ink); }
& .foot .roles { flex-basis: 100%; display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 6px; font-size: 12.5px; }

& .sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

/* ---------- narrow ---------- */
@media (max-width: 860px) {
  & .index { display: none; }
  & .bar { grid-template-columns: 1fr auto; padding: 0 14px; }
  & .rt .menu { display: inline-block; background: rgba(255, 255, 255, .72); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .14); }
  & .rt .login { display: none; }
  & .wrap { padding-left: 22px !important; padding-right: 22px !important; }
  & .foot { padding: 18px 22px 150px; }
}
@media (max-width: 560px) {
  & .pill { padding-left: 18px; }
  & .pill .tx small { display: none; }
  & .wrap { padding-left: 18px !important; padding-right: 18px !important; }
  & .pn { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  & .rise { opacity: 1; transform: none; transition: none; }
}
@media print {
  & .bar, & .pill, & .sheetm { display: none; }
  & { background: #fff; }
}
`;
