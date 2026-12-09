import styled from "styled-components";

/*
 * The public pages: the same desk, paper and glass as the app, on a page that scrolls.
 * Red pen = where an ATS trips. Yellow highlighter = what's on your resume.
 * Grey pencil = our notes. Green = a passing grade only. One glass pill holds the action.
 * Light only: the paper and the desk keep their colours whatever the system theme is.
 */
export const PublicRoot = styled.div`
& {
  --desk: #F3F4F1;
  --ink: #0D0E10;
  --ink-2: #4A4D55;
  --ink-3: #6E727B;
  --line: rgba(13, 14, 16, .10);
  --pen: #E0352B;
  --pencil: #8A8E96;
  --hl: #FFE14D;
  --pass: #138A52;
  --btn: #0D0E10;
  --btn-ink: #FFFFFF;
  --sheet-sh: 0 1px 0 rgba(0, 0, 0, .04), 0 10px 22px -14px rgba(0, 0, 0, .35), 0 0 0 1px rgba(0, 0, 0, .05);
  --ease: cubic-bezier(.2, .8, .2, 1);
  --ui: var(--font-geist), -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --mono: var(--font-geist-mono), ui-monospace, "SF Mono", Menlo, monospace;
  --doc: "RjResume", Roboto, Arial, sans-serif;

  position: relative;
  min-height: 100vh;
  background: var(--desk);
  color: var(--ink);
  font-family: var(--ui);
  -webkit-font-smoothing: antialiased;
  color-scheme: light;
  overflow-x: clip;
}
& *, & *::before, & *::after { box-sizing: border-box; }
& button { font-family: inherit; }
& a { color: inherit; }
/* the old global theme styles headings and paragraphs; the desk sets its own */
& h1, & h2, & h3, & h4, & h5 { color: inherit; }
& p { margin: 0; }
& :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

/* ---------- glass ---------- */
& .glass {
  position: relative;
  background: rgba(255, 255, 255, .46);
  -webkit-backdrop-filter: blur(22px) saturate(1.9);
  backdrop-filter: blur(22px) saturate(1.9);
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, .95), inset 0 -1px 1px rgba(255, 255, 255, .45), inset 0 0 0 1px rgba(255, 255, 255, .55), 0 0 0 .5px rgba(13, 14, 16, .16), 0 14px 34px -14px rgba(13, 14, 16, .32);
}
& .glass::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  z-index: 0;
  background: linear-gradient(165deg, rgba(255, 255, 255, .75) 0%, rgba(255, 255, 255, .08) 34%, rgba(255, 255, 255, 0) 66%, rgba(255, 255, 255, .32) 100%);
}
& .glass > * { position: relative; z-index: 1; }

/* ---------- the bar ---------- */
& .pb-bar {
  position: fixed;
  inset: 0 0 auto;
  z-index: 60;
  height: 64px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 0 22px;
  pointer-events: none;
}
& .pb-bar > * { pointer-events: auto; }
& .pb-edge {
  position: fixed;
  z-index: 55;
  inset: 0 0 auto;
  height: 110px;
  pointer-events: none;
  opacity: 0;
  transition: opacity .25s;
  background: linear-gradient(180deg, rgba(243, 244, 241, .96) 0%, rgba(243, 244, 241, .88) 55%, rgba(243, 244, 241, 0) 100%);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent);
  mask-image: linear-gradient(180deg, #000 55%, transparent);
}
& .pb-edge.on { opacity: 1; }
& .pb-mark {
  justify-self: start;
  font: 700 16px var(--ui);
  letter-spacing: -.02em;
  padding: 8px 6px;
  text-decoration: none;
}
& .pb-mark i, & .pb-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-left: 2px;
  border-radius: 50%;
  background: var(--hl);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .08);
}
& .pb-index { display: flex; gap: 2px; padding: 4px; border-radius: 999px; font: 500 14px var(--ui); }
& .pb-index a { color: var(--ink-2); text-decoration: none; padding: 7px 15px; border-radius: 999px; transition: color .15s; }
& .pb-index a:hover { color: var(--ink); }
& .pb-index a[aria-current] { color: var(--ink); font-weight: 600; background: rgba(255, 255, 255, .9); box-shadow: 0 1px 3px rgba(13, 14, 16, .14), inset 0 0 0 .5px rgba(13, 14, 16, .08); }
& .pb-rt { justify-self: end; display: flex; gap: 6px; align-items: center; }
& .pb-rt a, & .pb-menu {
  font: 500 14px var(--ui);
  color: var(--ink);
  text-decoration: none;
  padding: 9px 14px;
  border-radius: 999px;
  border: 0;
  background: none;
  cursor: pointer;
}
& .pb-rt a.pb-cta { background: var(--btn); color: var(--btn-ink); font-weight: 600; }
& .pb-menu { display: none; }
& .pb-sheet {
  position: fixed;
  z-index: 61;
  top: 64px;
  right: 14px;
  width: 220px;
  padding: 8px;
  border-radius: 20px;
  display: grid;
  animation: pb-pop .3s var(--ease) both;
}
& .pb-sheet a { padding: 11px 14px; border-radius: 12px; font: 500 16px var(--ui); text-decoration: none; color: var(--ink); }
& .pb-sheet a[aria-current] { font-weight: 600; background: rgba(255, 255, 255, .85); }
@keyframes pb-pop { from { opacity: 0; transform: translateY(-6px) scale(.97); } }

@media (max-width: 860px) {
  & .pb-bar { grid-template-columns: 1fr auto; padding: 0 14px; }
  & .pb-index { display: none; }
  & .pb-menu { display: inline-block; }
}
@media (max-width: 560px) {
  & .pb-rt .pb-login { display: none; }
}

/* ---------- the pill ---------- */
& .pb-pill {
  position: fixed;
  left: 50%;
  bottom: max(22px, env(safe-area-inset-bottom));
  z-index: 50;
  width: min(640px, calc(100% - 28px));
  padding: 8px 8px 8px 22px;
  border-radius: 30px;
  transform: translateX(-50%);
}
& .pb-pane { display: flex; align-items: center; gap: 8px; min-height: 48px; }
& .pb-tx { flex: 1; min-width: 0; font-size: 15px; line-height: 1.35; color: var(--ink-2); }
& .pb-tx b { color: var(--ink); font-weight: 600; }
& .pb-tx small { display: block; font-size: 13px; color: var(--ink-3); }
& .pb-swap { animation: pb-swap .35s var(--ease) both; }
@keyframes pb-swap { from { opacity: 0; transform: translateY(4px); } }
& .pb-btn {
  flex: none;
  min-height: 46px;
  padding: 0 22px;
  border: 0;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: 600 15.5px var(--ui);
  color: var(--btn-ink);
  background: var(--btn);
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  transition: transform .15s var(--ease);
}
& .pb-btn:active { transform: scale(.97); }
& .pb-btn.two { color: var(--ink); background: rgba(255, 255, 255, .75); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .12); padding: 0 18px; }
/* a counter inside the pill */
& .pb-stp { display: flex; align-items: center; gap: 4px; flex: none; }
& .pb-stp button { width: 42px; height: 42px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .75); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .14); font: 500 22px/1 var(--ui); color: var(--ink); cursor: pointer; }
& .pb-stp button:disabled { opacity: .35; cursor: default; }
& .pb-stp b { min-width: 76px; text-align: center; font: 600 16px/1.15 var(--ui); font-variant-numeric: tabular-nums; }
& .pb-stp b small { display: block; font: 400 11.5px var(--ui); color: var(--ink-3); }
@media (max-width: 560px) {
  & .pb-pill .pb-hide-p { display: none; }
  & .pb-pill:has(.pb-hide-p) .pb-pane { justify-content: flex-end; }
  & .pb-pill:has(.pb-hide-p) .pb-pane > .pb-btn { flex: 1; }
  & .pb-stp b { min-width: 58px; }
  & .pb-pill { padding-left: 18px; }
  & .pb-tx { font-size: 14.5px; }
  & .pb-tx small { display: none; }
  & .pb-btn { padding: 0 18px; font-size: 15px; }
}

/* ---------- headlines ---------- */
& .pb-k { display: block; margin-bottom: 14px; font: 600 12px var(--mono); letter-spacing: .06em; color: var(--ink-3); text-transform: uppercase; }
& .hl { font-style: normal; background: linear-gradient(transparent 58%, var(--hl) 58%, var(--hl) 92%, transparent 92%) 0 0 / 0% 100% no-repeat; animation: pb-hl .8s .3s cubic-bezier(.6, 0, .2, 1) forwards; }
& .hl.still { animation: none; background-size: 100% 100%; }
& .red { font-style: normal; color: var(--pen); }
@keyframes pb-hl { to { background-size: 100% 100%; } }
@media (prefers-reduced-motion: reduce) {
  & .hl { animation: none; background-size: 100% 100%; }
}

/* ---------- paper ---------- */
& .sheet {
  position: relative;
  z-index: 2;
  background: #fff;
  box-shadow: var(--sheet-sh);
  padding: 74px 60px 64px;
  font: 400 13.6px/1.58 var(--doc);
  color: #222;
}
& .sheet h3 { margin: 0; font: 700 28px var(--doc); color: #111; letter-spacing: -.01em; }
& .sheet .ct { margin-top: 6px; font-size: 12px; color: #555; padding-bottom: 16px; border-bottom: 1.5px solid #111; }
& .sheet h4 { margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #ddd; font: 700 12px var(--doc); letter-spacing: .1em; text-transform: uppercase; color: #111; }
& .sheet .row { display: flex; justify-content: space-between; gap: 12px; font-weight: 700; color: #111; margin-top: 10px; }
& .sheet .row span { font-weight: 400; color: #555; font-size: 12px; }
& .sheet .sub { font-weight: 500; color: #333; }
& .sheet ul { margin: 3px 0 0; padding-left: 18px; list-style: disc; }
& .sheet li { margin: 2px 0; }
& .sheet p { margin: 0; }
& .sheet mark { color: inherit; background: linear-gradient(transparent 52%, rgba(255, 225, 77, .9) 52%, rgba(255, 225, 77, .9) 94%, transparent 94%); padding: 0 1px; }
& .pn { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.3px; text-underline-offset: 4px; text-decoration-skip-ink: none; }

/* the grade, circled in pen */
& .pgr { position: absolute; z-index: 3; top: 30px; right: 34px; color: var(--pen); }
& .gr { position: relative; display: grid; place-items: center; width: 84px; height: 66px; color: var(--pen); }
& .gr.ok { color: var(--pass); }
& .gr svg { position: absolute; inset: 0; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; overflow: visible; }
& .gr svg path { stroke-dasharray: 1; animation: pb-draw .8s .1s cubic-bezier(.5, 0, .3, 1) both; }
& .gr b { font: 600 28px var(--ui); }
@keyframes pb-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

/* threads from a margin note to its line */
& .threads { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 3; }
& .threads path { fill: none; stroke: var(--pencil); stroke-width: 1; opacity: .5; stroke-linecap: round; }
& .threads circle { fill: var(--pencil); opacity: .6; }
& .threads.pen path { stroke: var(--pen); }
& .threads.pen circle { fill: var(--pen); }
& .threads .yy path { stroke: #B89B00; opacity: .55; }
& .threads .yy circle { fill: #B89B00; }
& .threads path.draw { stroke-dasharray: 1; animation: pb-draw .7s var(--ease) both; }

/* ---------- the receipt ---------- */
& .rc {
  position: relative;
  background: #fff;
  padding: 34px 34px 46px;
  font: 400 14px/1.75 var(--mono);
  color: #222;
  box-shadow: 0 1px 0 rgba(0, 0, 0, .04), 0 18px 30px -20px rgba(0, 0, 0, .4), 0 0 0 1px rgba(0, 0, 0, .04);
  transform: rotate(-.8deg);
  transform-origin: 50% 0;
  -webkit-mask: linear-gradient(#000, #000) top / 100% calc(100% - 10px) no-repeat, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 10'%3E%3Cpath d='M0 0h20v2l-5 8-5-8-5 8-5-8z'/%3E%3C/svg%3E") bottom / 20px 10px repeat-x;
  mask: linear-gradient(#000, #000) top / 100% calc(100% - 10px) no-repeat, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 10'%3E%3Cpath d='M0 0h20v2l-5 8-5-8-5 8-5-8z'/%3E%3C/svg%3E") bottom / 20px 10px repeat-x;
}
& .rc.print { animation: pb-print 1.1s steps(16) both; }
@keyframes pb-print { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
& .rc .rc-hd { text-align: center; margin-bottom: 16px; }
& .rc .rc-hd b { display: block; font: 700 17px var(--ui); letter-spacing: -.02em; color: #111; }
& .rc .rc-hd span { color: #888; font-size: 12px; }
& .rc .rc-r { display: flex; gap: 8px; align-items: baseline; }
& .rc .rc-r em { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; color: #bbb; font-style: normal; }
& .rc .rc-r em::before { content: "................................................................................"; }
& .rc .rc-r b { font-weight: 600; color: #111; white-space: nowrap; }
& .rc .rc-r.z b { color: var(--pass); }
& .rc .rc-r.pick { background: linear-gradient(transparent 50%, var(--hl) 50%, var(--hl) 94%, transparent 94%); }
& .rc .rc-r.alt span, & .rc .rc-r.alt b { color: #999; text-decoration: line-through; text-decoration-color: var(--pen); text-decoration-thickness: 2px; }
& .rc hr { border: 0; border-top: 1.5px dashed #ccc; margin: 12px 0; }
& .rc .rc-lab { color: #888; font-size: 11.5px; letter-spacing: .08em; }
& .rc .rc-fine { margin-top: 12px; font-size: 12.5px; color: #555; line-height: 1.55; }
@media (prefers-reduced-motion: reduce) {
  & .rc.print { animation: none; }
}

/* ---------- foot ---------- */
& .pb-foot {
  max-width: 1050px;
  margin: 0 auto;
  padding: 22px 0 0;
  border-top: 1px solid var(--line);
  font-size: 13.5px;
  color: var(--ink-3);
}
& .pb-foot .pb-links { display: flex; flex-wrap: wrap; gap: 10px 26px; align-items: baseline; }
& .pb-foot .pb-links > b { color: var(--ink); font-weight: 700; letter-spacing: -.02em; margin-right: auto; }
& .pb-foot a { color: var(--ink-2); text-decoration: none; }
& .pb-foot a:hover { color: var(--ink); }
& .pb-foot .pb-roles { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 12.5px; }
& .pb-foot .pb-roles span { color: var(--ink-3); }
& .pb-foot .pb-roles a { color: var(--ink-3); }

& .sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
`;
