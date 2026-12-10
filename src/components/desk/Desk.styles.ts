import styled from "styled-components";

/*
 * The desk. Nothing is counted; everything is shown.
 * Paper is yours (resume, letter); a posting is never paper: its words are type on the desk.
 * Red pen = what still keeps you out. Yellow = yours. Grey pencil = what we changed, or optional.
 * Green = a passing grade only. A dashed pencil outline = something that doesn't exist yet.
 * Light only: the paper and the desk keep their colours whatever the system theme is.
 */
export const DeskRoot = styled.div`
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
  --btn2: rgba(13, 14, 16, .07);
  --glass: rgba(255, 255, 255, .74);
  --glass-edge: rgba(13, 14, 16, .08);
  --glass-sh: 0 24px 60px -24px rgba(0, 0, 0, .35), 0 2px 8px -2px rgba(0, 0, 0, .12);
  --sheet-sh: 0 1px 0 rgba(0, 0, 0, .04), 0 18px 40px -22px rgba(0, 0, 0, .30), 0 0 0 1px rgba(0, 0, 0, .05);
  --slot: rgba(13, 14, 16, .24);
  --ui: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --mono: var(--font-geist-mono), ui-monospace, "SF Mono", Menlo, monospace;
  --doc: "RjResume", Roboto, Arial, sans-serif;
  /* A4 at 96 dpi; the PDF's units */
  --mm: 3.7795px;
  --pt: 1.3333px;

  position: fixed;
  inset: 0;
  z-index: 1045;
  display: flex;
  flex-direction: column;
  background: var(--desk);
  color: var(--ink);
  color-scheme: light;
  font: 14px/1.4 var(--ui);
  -webkit-font-smoothing: antialiased;
}
& *, & *::before, & *::after { box-sizing: border-box; }
& button, & input, & textarea { font-family: inherit; }
& h1, & h2, & h3, & p { color: inherit; font-size: inherit; line-height: inherit; font-weight: inherit; margin: 0; }
& a { color: inherit; }
& :focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: 4px; }
.dk-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* ---------- the top bar: wordmark, an index of what's on the desk, you ---------- */
.dk-bar { flex: none; position: relative; z-index: 20; height: 60px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 28px; background: var(--desk); }
.dk-mark { justify-self: start; font: 700 16px var(--ui); letter-spacing: -.02em; text-decoration: none; }
.dk-mark i { display: inline-block; width: 7px; height: 7px; margin-left: 2px; border-radius: 50%; background: var(--hl); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .08); }
.dk-index { display: flex; gap: 26px; font: 500 14px var(--ui); }
.dk-index a { color: var(--ink-3); text-decoration: none; transition: color .2s; }
.dk-index a:hover { color: var(--ink); }
.dk-index a[aria-current] { color: var(--ink); font-weight: 600; }
.dk-me { position: relative; justify-self: end; display: flex; align-items: center; gap: 14px; font: 500 13px var(--ui); color: var(--ink-3); }
.dk-me b { font: 600 13px var(--mono); color: var(--ink); }
.dk-me .dk-cr { color: var(--ink-3); text-decoration: none; }
.dk-av { width: 30px; height: 30px; border: 0; padding: 0; border-radius: 50%; display: grid; place-items: center; font: 600 13px var(--ui); color: var(--ink); background: rgba(13, 14, 16, .08); cursor: pointer; }
.dk-menu { position: absolute; top: 40px; right: 0; min-width: 180px; padding: 6px; border-radius: 16px; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); display: grid; animation: dk-rise .25s cubic-bezier(.2, .8, .2, 1); }
.dk-menu a, .dk-menu button { display: block; width: 100%; padding: 10px 12px; border: 0; border-radius: 10px; background: none; text-align: left; font: 500 14px var(--ui); color: var(--ink); text-decoration: none; cursor: pointer; }
.dk-menu a:hover, .dk-menu button:hover { background: var(--btn2); }
.dk-menu small { display: block; padding: 8px 12px 6px; font-size: 12.5px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; }
.dk-menu hr { margin: 4px 6px; border: 0; border-top: 1px solid var(--line); }
.dk-back { display: none; font: 500 15px var(--ui); text-decoration: none; }
@keyframes dk-rise { from { opacity: 0; transform: translateY(4px); } }

.dk-desk { flex: 1; min-height: 0; overflow: auto; padding: 40px 56px 170px; scrollbar-width: none; }
.dk-desk::-webkit-scrollbar { display: none; }
.dk-inner { max-width: 1180px; margin: 0 auto; }

/* ---------- a sheet of paper: a real A4 page, scaled ---------- */
.dk-sheet { position: relative; aspect-ratio: 210 / 297; background: #FFFFFF; border-radius: 2px; box-shadow: var(--sheet-sh); overflow: hidden; }
.dk-sheet .dk-a4 { position: absolute; top: 0; left: 0; width: calc(210 * var(--mm)); height: calc(297 * var(--mm)); transform-origin: 0 0; transform: scale(var(--s, .3)); pointer-events: none; }

/* the grade, circled in pen in the paper's corner */
.dk-grade { position: absolute; z-index: 3; width: 78px; height: 62px; display: grid; place-items: center; color: #E0352B; pointer-events: none; }
.dk-grade svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.dk-grade path { fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-dasharray: 260; stroke-dashoffset: 0; animation: dk-circle .7s cubic-bezier(.6, 0, .3, 1) both; }
.dk-grade b { font: 700 28px/1 var(--ui); letter-spacing: -.04em; transform: rotate(-4deg); }
.dk-grade.dk-pass { color: #138A52; }
.dk-grade.dk-sm { width: 58px; height: 46px; } .dk-grade.dk-sm b { font-size: 21px; }
.dk-grade.dk-xs { width: 44px; height: 35px; } .dk-grade.dk-xs b { font-size: 15px; }
.dk-grade.dk-lg { width: 96px; height: 76px; } .dk-grade.dk-lg b { font-size: 34px; }
.dk-grade.dk-wait b { color: var(--ink-3); font-weight: 500; }
.dk-was { position: absolute; left: -46px; top: 22px; font: 600 22px var(--ui); color: #E0352B; text-decoration: line-through; text-decoration-thickness: 2px; transform: rotate(-4deg); }
@keyframes dk-circle { from { stroke-dashoffset: 260; } }

/* something that doesn't exist yet: an outline in pencil */
.dk-slot { display: grid; place-items: center; aspect-ratio: 210 / 297; border-radius: 3px; border: 1.5px dashed var(--slot); color: var(--ink-3); text-align: center; padding: 24px; text-decoration: none; }
.dk-slot b { display: block; font: 600 16px/1.3 var(--ui); color: var(--ink); }
.dk-slot span { display: block; margin-top: 6px; font-size: 13px; }

/* the job: a black band with the company and the role */
.dk-band { display: inline-flex; flex-direction: column; gap: 2px; max-width: 100%; padding: 9px 14px 10px; background: #0D0E10; color: #FFFFFF; border-radius: 3px; box-shadow: 0 10px 20px -12px rgba(0, 0, 0, .5); text-align: left; }
.dk-band b { font: 600 13px/1.2 var(--ui); letter-spacing: -.005em; overflow: hidden; text-overflow: ellipsis; }
.dk-band i { font: 400 11.5px/1.2 var(--ui); font-style: normal; color: rgba(255, 255, 255, .62); overflow: hidden; text-overflow: ellipsis; }
.dk-band.dk-big { padding: 14px 20px 15px; gap: 4px; border-radius: 4px; }
.dk-band.dk-big b { font-size: 22px; letter-spacing: -.02em; }
.dk-band.dk-big i { font-size: 14px; }

/* ---------- the page, drawn like the PDF (Roboto, A4 at 96 dpi) ---------- */
.dk-doc { min-height: calc(297 * var(--mm)); padding: calc(16 * var(--mm)) calc(18 * var(--mm)); background: #FFFFFF; color: #333333; font: 400 calc(9.5 * var(--pt)) / calc(5 * var(--mm)) var(--doc); overflow-wrap: anywhere; text-align: left; }
.dk-doc .dk-nm { margin-top: calc(1.85 * var(--mm)); font-size: calc(22 * var(--pt)); font-weight: 700; line-height: calc(7 * var(--mm)); color: var(--theme, #111111); }
.dk-doc .dk-ct { margin-top: calc(2.57 * var(--mm)); font-size: calc(9 * var(--pt)); color: #555555; white-space: pre-wrap; }
.dk-doc .dk-dv { height: 0; margin: calc(6.58 * var(--mm)) 0 calc(4 * var(--mm)); border-top: calc(.5 * var(--mm)) solid var(--theme, #111111); }
.dk-doc .dk-dh { padding: calc(4.75 * var(--mm)) 0 calc(1.27 * var(--mm)); margin-bottom: calc(1.5 * var(--mm)); border-bottom: calc(.2 * var(--mm)) solid var(--rule, #C4C4C4); font-size: calc(10.5 * var(--pt)); font-weight: 700; letter-spacing: calc(.35 * var(--mm)); color: var(--theme, #111111); }
.dk-doc .dk-dv + .dk-dh { padding-top: calc(1.23 * var(--mm)); }
.dk-doc .dk-para { white-space: pre-wrap; }
.dk-doc .dk-para.dk-summary { margin-bottom: var(--mm); }
.dk-doc .dk-row { display: flex; justify-content: space-between; align-items: baseline; gap: calc(4 * var(--mm)); padding-bottom: calc(.4 * var(--mm)); line-height: calc(4.4 * var(--mm)); }
.dk-doc .dk-row b { font-size: calc(10.5 * var(--pt)); font-weight: 700; color: #000000; }
.dk-doc .dk-row span { flex: none; font-size: calc(9 * var(--pt)); color: #666666; }
.dk-doc .dk-sub { line-height: calc(4.8 * var(--mm)); color: #444444; }
.dk-doc .dk-sub.dk-bold { font-weight: 700; }
.dk-doc .dk-details { font-size: calc(9 * var(--pt)); line-height: calc(4.4 * var(--mm)); color: #444444; }
.dk-doc ul { margin: 0; padding: 0; list-style: none; }
.dk-doc li { position: relative; margin: 0 0 calc(.8 * var(--mm)); padding-left: calc(8 * var(--mm)); line-height: calc(4.4 * var(--mm)); }
.dk-doc li::before { content: "•"; position: absolute; left: calc(3 * var(--mm)); }
.dk-doc .dk-gap-entry { height: calc(3.5 * var(--mm)); }
.dk-doc .dk-gap-education { height: calc(2.5 * var(--mm)); }
.dk-doc .dk-gap-cert { height: calc(2 * var(--mm)); }
.dk-doc mark { background: linear-gradient(transparent 10%, #FFE14D 10%, #FFE14D 92%, transparent 92%); color: inherit; padding: 0 2px; }
/* a resume as it was uploaded: its own lines, in the same type */
.dk-doc .dk-ln { white-space: pre-wrap; }
.dk-doc .dk-ln.dk-lname { font-size: calc(22 * var(--pt)); font-weight: 700; line-height: calc(7 * var(--mm)); color: #111111; margin: calc(1.85 * var(--mm)) 0 calc(2.5 * var(--mm)); }
.dk-doc .dk-ln.dk-lhead { margin-top: calc(3 * var(--mm)); font-size: calc(10.5 * var(--pt)); font-weight: 700; letter-spacing: calc(.35 * var(--mm)); color: #111111; }
/* change bar: a pencil line in the left margin beside anything we rewrote */
.dk-doc .dk-chg { position: relative; }
.dk-doc .dk-chg::after { content: ""; position: absolute; left: calc(-7 * var(--mm)); top: 2px; bottom: 2px; width: 2px; border-radius: 2px; background: #9A9EA6; }
/* a letter */
.dk-doc.dk-letter { font-size: calc(10.5 * var(--pt)); line-height: calc(5.8 * var(--mm)); color: #222222; padding: calc(25 * var(--mm)) calc(25 * var(--mm)); }
.dk-doc.dk-letter p { margin: 0 0 calc(4 * var(--mm)); white-space: pre-wrap; }
.dk-doc.dk-letter .dk-from { margin-bottom: calc(9 * var(--mm)); }
.dk-doc.dk-letter .dk-from b { display: block; font-size: calc(16 * var(--pt)); color: #111111; margin-bottom: calc(1 * var(--mm)); line-height: 1.3; }
.dk-doc.dk-letter .dk-from span { color: #555555; font-size: calc(9 * var(--pt)); }
.dk-doc.dk-letter .dk-date { color: #555555; margin-bottom: calc(7 * var(--mm)); }

/* ---------- the pill: one glass bar holds every action ---------- */
.dk-pill { position: fixed; left: 50%; bottom: max(24px, env(safe-area-inset-bottom)); z-index: 30; width: min(600px, calc(100% - 32px)); padding: 8px 8px 8px 22px; border-radius: 26px; transform: translateX(-50%); background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); transition: padding .45s cubic-bezier(.32, .72, 0, 1), border-radius .45s; }
.dk-pill.dk-open { padding: 18px; border-radius: 28px; }
.dk-pane { display: flex; align-items: center; gap: 12px; min-height: 48px; animation: dk-pane .35s cubic-bezier(.2, .8, .2, 1); }
@keyframes dk-pane { from { opacity: 0; transform: translateY(3px); } }
.dk-tx { flex: 1; min-width: 0; font-size: 15px; line-height: 1.35; color: var(--ink-2); }
.dk-tx b { color: var(--ink); font-weight: 600; }
.dk-tx small { display: block; font-size: 13px; color: var(--ink-3); }
.dk-tx .dk-err { color: var(--pen); }
.dk-field { flex: 1; min-width: 0; padding: 0; border: 0; background: none; text-align: left; font: 400 16px var(--ui); color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: text; }
.dk-kbd { flex: none; font: 500 12px var(--mono); color: var(--ink-3); padding: 4px 7px; border-radius: 7px; box-shadow: inset 0 0 0 1px var(--line); }
.dk-btn { flex: none; height: 46px; padding: 0 22px; border: 0; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font: 600 15.5px var(--ui); color: var(--btn-ink); background: var(--btn); cursor: pointer; white-space: nowrap; text-decoration: none; transition: transform .15s, opacity .2s; }
.dk-btn:active { transform: scale(.97); }
.dk-btn:disabled, .dk-btn.dk-off { opacity: .28; cursor: default; transform: none; }
.dk-btn.dk-two { color: var(--ink); background: var(--btn2); padding: 0 18px; }
.dk-paste textarea { display: block; width: 100%; height: 150px; resize: none; border: 0; outline: none; background: transparent; font: 400 14.5px/1.5 var(--ui); color: var(--ink); padding: 2px 4px; }
.dk-paste textarea::placeholder { color: var(--ink-3); }
.dk-foot { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
.dk-foot > span { flex: 1; min-width: 0; font-size: 13px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-foot > span b { color: var(--ink); font-weight: 600; }
.dk-foot .dk-err { color: var(--pen); white-space: normal; }
.dk-x { flex: none; width: 34px; height: 34px; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--btn2); color: var(--ink-2); cursor: pointer; }
.dk-x svg { width: 12px; height: 12px; }
.dk-dots::after { content: ""; display: inline-block; width: 1.2em; text-align: left; animation: dk-dots 1.2s steps(4) infinite; }
@keyframes dk-dots { 0% { content: ""; } 25% { content: "."; } 50% { content: ".."; } 75% { content: "..."; } }
/* letter options: two quiet rows of words, the button on the right */
.dk-opts { gap: 16px; }
.dk-rows { flex: 1; display: grid; gap: 6px; }
.dk-r { display: flex; gap: 4px; align-items: center; }
.dk-r > span { width: 56px; color: var(--ink-3); font-size: 13px; }
.dk-r button { border: 0; background: none; padding: 4px 9px; border-radius: 8px; font: 500 14px var(--ui); color: var(--ink-3); cursor: pointer; }
.dk-r button[aria-pressed="true"] { color: var(--ink); background: var(--btn2); font-weight: 600; }

/* ================= THE DESK (dashboard) ================= */
.dk-say { margin: 0 0 44px; max-width: 24em; font: 650 42px/1.08 var(--ui); letter-spacing: -.035em; text-wrap: balance; }
.dk-say em { display: block; font-style: normal; color: var(--ink-3); }
.dk-say .dk-green { color: var(--pass); }
.dk-say .dk-red { color: var(--pen); }
.dk-table { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 88px; align-items: start; }
.dk-jobs { min-width: 0; width: max-content; max-width: 100%; }
.dk-lbl { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; margin: 0 0 18px; font: 500 13px var(--ui); color: var(--ink-3); }
.dk-lbl a { color: var(--ink-3); text-decoration: none; }
.dk-lbl a:hover { color: var(--ink); }

.dk-mine { position: relative; display: block; width: 300px; text-decoration: none; }
.dk-mine .dk-sheet { transition: transform .35s cubic-bezier(.2, .8, .2, 1); }
.dk-mine:hover .dk-sheet { transform: translateY(-4px); }
.dk-mine .dk-grade { top: 10px; right: 10px; }
.dk-cap { margin-top: 16px; display: grid; gap: 3px; min-width: 0; }
.dk-cap b { font: 600 15px var(--ui); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-cap span { font-size: 13.5px; color: var(--ink-3); }
.dk-cap .dk-pen { color: var(--pen); }
.dk-cap .dk-pencil::before { content: "+ "; }

.dk-stacks { display: grid; grid-template-columns: repeat(3, 216px); gap: 52px; }
.dk-stack { position: relative; display: block; min-width: 0; text-decoration: none; }
.dk-pile { position: relative; padding: 0 12px 10px 0; }
.dk-pile > .dk-sheet:not(.dk-under) { position: relative; z-index: 2; transition: transform .45s cubic-bezier(.2, .8, .2, 1); }
.dk-pile .dk-under { position: absolute; z-index: 1; inset: 0 12px 10px 0; transition: transform .45s cubic-bezier(.2, .8, .2, 1); }
.dk-pile .dk-under.dk-u1 { transform: translate(7px, 5px) rotate(1.6deg); }
.dk-pile .dk-under.dk-slot { padding: 0; background: transparent; }
.dk-stack:hover .dk-under.dk-u1 { transform: translate(30px, 2px) rotate(5deg); }
.dk-stack:hover .dk-pile > .dk-sheet:not(.dk-under) { transform: translateY(-3px); }
.dk-pile .dk-slot.dk-top { position: relative; z-index: 2; padding: 0 12px 34px; }
.dk-pile .dk-slot.dk-top b { font-size: 14px; }
.dk-stack .dk-grade { top: 6px; right: 18px; }
.dk-stack .dk-band { position: absolute; z-index: 4; left: -8px; right: 4px; bottom: 30%; padding: 8px 12px 9px; }
.dk-stack .dk-band b { font-size: 13.5px; white-space: nowrap; }
.dk-stack .dk-band i { font-size: 12px; white-space: nowrap; }
.dk-stack .dk-cap { margin-top: 14px; }
.dk-ghost .dk-slot b { font-size: 14px; }

@media (max-width: 1099px) {
  .dk-desk { padding: 32px 36px 170px; }
  .dk-say { font-size: 34px; margin-bottom: 34px; }
  .dk-table { grid-template-columns: 1fr; gap: 44px; }
  .dk-jobs { width: auto; }
  .dk-mineRow { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 26px; align-items: end; }
  .dk-mine { width: 220px; }
  .dk-mineRow .dk-cap { margin: 0 0 8px; }
  .dk-stacks { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 34px; }
}
@media (max-width: 640px) {
  .dk-bar { height: auto; grid-template-columns: 1fr auto; grid-template-areas: "mark me" "index index"; row-gap: 6px; padding: 12px 18px 8px; }
  .dk-mark { grid-area: mark; }
  .dk-me { grid-area: me; }
  .dk-index { grid-area: index; gap: 22px; font-size: 15px; overflow-x: auto; scrollbar-width: none; }
  .dk-me .dk-cr { display: none; }
  .dk-desk { padding: 14px 18px 180px; }
  .dk-say { font-size: 28px; margin-bottom: 26px; }
  .dk-table { gap: 34px; }
  .dk-mine { width: 150px; }
  .dk-mine .dk-grade { top: 4px; right: 4px; width: 50px; height: 40px; } .dk-mine .dk-grade b { font-size: 18px; }
  .dk-mine .dk-slot { padding: 12px; } .dk-slot b { font-size: 14px; }
  .dk-stacks { display: flex; gap: 26px; overflow-x: auto; margin: 0 -18px; padding: 22px 18px 8px; scrollbar-width: none; }
  .dk-stack { flex: 0 0 148px; }
  .dk-stack .dk-grade { top: 2px; right: 14px; width: 46px; height: 37px; } .dk-stack .dk-grade b { font-size: 16px; }
  .dk-stack .dk-band { padding: 6px 9px 7px; } .dk-stack .dk-band b { font-size: 12px; } .dk-stack .dk-band i { font-size: 11px; }
  .dk-pill { padding-left: 18px; }
  .dk-kbd, .dk-hideP { display: none; }
  .dk-tx small.dk-hideP { display: none; }
}

/* ================= A JOB (its stack, opened) ================= */
.dk-work { position: relative; display: grid; grid-template-columns: 150px minmax(0, auto) 280px; gap: 36px; justify-content: center; align-items: start; }
.dk-work.dk-wide-asks { grid-template-columns: 150px minmax(0, 1060px); }
.dk-rail { position: sticky; top: 0; display: grid; gap: 22px; padding-top: 4px; }
.dk-leaf { position: relative; display: block; width: 104px; border: 0; padding: 0; background: none; text-align: left; cursor: pointer; color: inherit; transition: transform .4s cubic-bezier(.2, .8, .2, 1); }
.dk-leaf[aria-current] { transform: translateX(18px); }
.dk-leaf .dk-sheet, .dk-leaf .dk-slot { width: 104px; }
.dk-leaf .dk-slot { padding: 8px; font: 500 12px/1.3 var(--ui); }
.dk-leaf > span { display: block; margin-top: 8px; font: 500 13px var(--ui); color: var(--ink-3); }
.dk-leaf[aria-current] > span { color: var(--ink); font-weight: 600; }
.dk-leaf .dk-grade { top: 2px; right: 0; }
.dk-leaf .dk-band { width: 128px; padding: 8px 10px 9px; } .dk-leaf .dk-band b { font-size: 12px; } .dk-leaf .dk-band i { font-size: 11px; }
.dk-leaf.dk-posting[aria-current] { transform: translateX(10px); }
.dk-leaf.dk-posting { width: auto; }
.dk-leaf .dk-band { max-width: none; }

.dk-pagebox { position: relative; min-width: 0; }
.dk-pagebox > .dk-page, .dk-pagebox > .dk-slotpage { zoom: var(--pz, 1); }
.dk-page { position: relative; width: calc(210 * var(--mm)); background: #FFFFFF; border-radius: 2px; box-shadow: var(--sheet-sh); animation: dk-out .45s cubic-bezier(.2, .8, .2, 1); }
.dk-page > .dk-grade { top: 34px; right: 40px; }
@keyframes dk-out { from { opacity: 0; transform: translateX(-14px); } }
.dk-slotpage { width: calc(210 * var(--mm)); height: calc(297 * var(--mm)); border: 2px dashed var(--slot); border-radius: 3px; display: grid; place-items: center; text-align: center; color: var(--ink-3); padding: 60px; }
.dk-slotpage b { display: block; color: var(--ink); font: 600 30px var(--ui); letter-spacing: -.02em; }
.dk-slotpage span { display: block; margin-top: 10px; font-size: 20px; line-height: 1.4; }

/* margin notes */
.dk-margin { position: relative; width: 280px; align-self: stretch; }
.dk-nt { position: absolute; left: 0; right: 0; display: flex; gap: 10px; align-items: baseline; font: 500 14px/1.35 var(--ui); color: var(--pen); transition: top .3s; }
.dk-nt::before { content: ""; flex: none; width: 34px; height: 1px; background: currentColor; opacity: .5; transform: translateY(-4px); }
.dk-nt.dk-pencil { color: var(--ink-2); }
.dk-nt.dk-pencil::before { background: var(--pencil); opacity: .8; }
.dk-nt em { font: 600 12px var(--mono); font-style: normal; white-space: nowrap; color: var(--pen); }
.dk-pin { position: absolute; right: 22px; z-index: 4; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font: 700 14px var(--ui); color: #FFFFFF; background: #E0352B; }
.dk-pin.dk-pencil { background: #8A8E96; }

/* the job's asks: their words on the desk, each answered by a strip cut from your resume */
.dk-asks { width: 100%; padding-bottom: 40px; animation: dk-pane .4s cubic-bezier(.2, .8, .2, 1); }
.dk-jobhead { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; margin: 0 0 26px; }
.dk-lede { margin: 16px 0 0; max-width: 34em; font-size: 15px; line-height: 1.5; color: var(--ink-3); }
.dk-jobhead .dk-grade { position: relative; flex: none; margin: 4px 8px 0 0; }
.dk-grp { margin: 30px 0 4px; font: 500 13px var(--ui); color: var(--ink-3); }
.dk-ask { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr); gap: 40px; align-items: start; padding: 18px 0; border-top: 1px solid var(--line); }
.dk-ask q { quotes: none; font: 500 19px/1.4 var(--ui); letter-spacing: -.01em; color: var(--ink); text-wrap: pretty; }
.dk-ask q::before { content: "“"; color: var(--ink-3); margin-left: -.42em; }
.dk-ask q::after { content: "”"; color: var(--ink-3); }
.dk-strip { position: relative; background: #FFFFFF; padding: 11px 16px 12px; border-radius: 1px; box-shadow: 0 1px 0 rgba(0, 0, 0, .04), 0 8px 18px -12px rgba(0, 0, 0, .35), 0 0 0 1px rgba(0, 0, 0, .05); font: 400 13.5px/1.5 var(--doc); color: #333333; transform: rotate(-.35deg); }
.dk-ask:nth-child(odd) .dk-strip { transform: rotate(.3deg); }
.dk-strip small { display: block; margin-bottom: 3px; font: 500 10.5px var(--ui); letter-spacing: .06em; text-transform: uppercase; color: #9A9EA6; }
.dk-strip mark { background: linear-gradient(transparent 8%, #FFE14D 8%, #FFE14D 94%, transparent 94%); color: inherit; padding: 0 2px; }
.dk-gapline { height: 46px; border: 1.5px dashed var(--slot); border-radius: 2px; }
.dk-ans .dk-pen, .dk-ans .dk-pencil { margin: 10px 0 0 2px; font: 500 14px/1.4 var(--ui); color: var(--pen); }
.dk-ans .dk-pen em { font: 600 12px var(--mono); font-style: normal; margin-left: 8px; }
.dk-ans .dk-pen em.dk-opt { color: var(--ink-3); }
.dk-ans .dk-pencil { color: var(--ink-2); font-weight: 400; }
.dk-full { display: inline-block; margin-top: 26px; padding: 0; border: 0; background: none; color: var(--ink-2); font: 500 14px var(--ui); border-bottom: 1px solid var(--line); cursor: pointer; }
.dk-posting { margin-top: 18px; max-width: 46em; font: 400 15px/1.6 var(--ui); color: var(--ink-2); white-space: pre-wrap; }
.dk-reading .dk-ask q { color: transparent; background: linear-gradient(90deg, rgba(13,14,16,.06), rgba(13,14,16,.11), rgba(13,14,16,.06)); background-size: 200% 100%; border-radius: 6px; animation: dk-shimmer 1.4s linear infinite; }
.dk-reading .dk-ask q::before, .dk-reading .dk-ask q::after { content: none; }
@keyframes dk-shimmer { to { background-position: -200% 0; } }

&.dk-jobdesk .dk-desk { padding: 28px 40px 170px; }
@media (max-width: 1099px) { &.dk-jobdesk .dk-desk { padding: 24px 32px 180px; } }
@media (max-width: 640px) { &.dk-jobdesk .dk-desk { padding: 12px 18px 190px; } }

/* narrow: the stack is a row on top, the page shrinks to fit, notes are listed under it */
&.dk-narrow .dk-work, &.dk-narrow .dk-work.dk-wide-asks { grid-template-columns: minmax(0, 1fr); gap: 20px; justify-items: center; }
&.dk-narrow .dk-rail { position: static; grid-auto-flow: column; justify-content: center; align-items: start; gap: 18px; width: 100%; padding: 0; }
&.dk-narrow .dk-leaf, &.dk-narrow .dk-leaf .dk-sheet, &.dk-narrow .dk-leaf .dk-slot { width: 84px; }
&.dk-narrow .dk-leaf .dk-band { width: 112px; }
&.dk-narrow .dk-leaf[aria-current], &.dk-narrow .dk-leaf.dk-posting[aria-current] { transform: translateY(-8px); }
&.dk-narrow .dk-margin { width: 100%; max-width: 680px; }
&.dk-narrow .dk-nt { position: static; padding: 13px 0; border-top: 1px solid var(--line); font-size: 15px; }
&.dk-narrow .dk-nt::before { content: attr(data-n); width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 12px var(--ui); color: #FFFFFF; background: #E0352B; opacity: 1; transform: translateY(3px); }
&.dk-narrow .dk-nt.dk-pencil::before { background: #8A8E96; }
&.dk-narrow .dk-pagebox { width: 100%; display: flex; justify-content: center; }
&.dk-narrow .dk-asks { justify-self: stretch; }
&.dk-narrow .dk-ask { grid-template-columns: 1fr; gap: 12px; }

@media (max-width: 640px) {
  .dk-bar.dk-job { grid-template-columns: auto 1fr auto; grid-template-areas: none; gap: 12px; padding: 0 18px; height: 52px; }
  .dk-bar.dk-job .dk-index, .dk-bar.dk-job .dk-mark { display: none; }
  .dk-bar.dk-job .dk-back { display: block; }
  .dk-bar.dk-job .dk-me { grid-area: auto; }
  .dk-ttl { justify-self: center; font: 600 15px var(--ui); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  &.dk-narrow .dk-rail { gap: 14px; }
  &.dk-narrow .dk-leaf, &.dk-narrow .dk-leaf .dk-sheet, &.dk-narrow .dk-leaf .dk-slot { width: 64px; }
  &.dk-narrow .dk-leaf .dk-band { width: 96px; padding: 7px 9px; } &.dk-narrow .dk-leaf .dk-band i { display: none; }
  &.dk-narrow .dk-leaf .dk-grade { width: 32px; height: 26px; top: 0; } &.dk-narrow .dk-leaf .dk-grade b { font-size: 11px; }
  &.dk-narrow .dk-leaf > span { font-size: 12px; text-align: center; }
  .dk-pin { width: 40px; height: 40px; font-size: 22px; right: 10px; }
  .dk-ask q { font-size: 17px; }
  .dk-band.dk-big b { font-size: 18px; }
  .dk-lede { display: none; }
  .dk-jobhead .dk-grade { width: 70px; height: 56px; } .dk-jobhead .dk-grade b { font-size: 26px; }
  .dk-btn { padding: 0 16px; font-size: 15px; }
  .dk-btn.dk-two.dk-hideP { display: none; }
  .dk-r > span { display: none; }
  .dk-r button { padding: 4px 6px; font-size: 13.5px; }
}
@media (min-width: 641px) { .dk-ttl { display: none; } }
/* ================= JOBS: the wallet =================
   Each job is a black pass. The one closest to done lies on top, open, with its line:
   Matched → Tailored → Ready. Done = solid, next = dashed and breathing. */
.dk-btn small { font: 500 12.5px var(--ui); opacity: .62; }
.dk-band.dk-dashed { background: none; color: var(--ink); box-shadow: none; outline: 1.5px dashed var(--slot); outline-offset: -1.5px; }
.dk-band.dk-dashed i { color: var(--ink-3); }
.dk-wallet { max-width: 640px; margin: 24px auto 0; }
.dk-wl-hd h1 { font: 600 30px/1.15 var(--ui); letter-spacing: -.025em; text-wrap: balance; }
.dk-wl-hd p { margin-top: 8px; font-size: 15px; color: var(--ink-3); }
.dk-wl-hd button { font: 500 15px var(--ui); color: var(--ink); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-decoration-color: var(--slot); text-underline-offset: 4px; }
.dk-wl-hd .dk-kbd { padding: 2px 6px; margin-left: 2px; }
.dk-wl-first { display: grid; justify-items: center; text-align: center; padding-top: 90px; }
.dk-wl-first .dk-band { min-width: 380px; align-items: center; }
.dk-wl-first p { margin-top: 28px; max-width: 28em; font-size: 16px; line-height: 1.5; color: var(--ink-3); }
.dk-wl-first p b { color: var(--ink); font-weight: 600; }
.dk-cardes { list-style: none; margin: 30px 0 0; padding: 0; display: grid; }
.dk-cardes li + li { margin-top: -14px; }
.dk-cardes li:first-child + li { margin-top: 18px; }
.dk-card { position: relative; display: block; width: 100%; padding: 0 24px; border: 0; border-radius: 16px; text-align: left; cursor: pointer; color: #FFFFFF; font-family: var(--ui);
  background: #0D0E10 linear-gradient(180deg, rgba(255, 255, 255, .07), rgba(255, 255, 255, 0) 60px);
  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, .08), 0 18px 30px -22px rgba(0, 0, 0, .7), 0 0 0 .5px rgba(0, 0, 0, .4); }
.dk-card.dk-done:not(.dk-front) { background-color: #1D1E22; }
.dk-card:focus-visible { outline-offset: 3px; border-radius: 16px; }
.dk-card-top { display: flex; align-items: center; gap: 14px; height: 70px; }
.dk-card-nm { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 10px; white-space: nowrap; overflow: hidden; }
.dk-card-nm b { font: 600 17px var(--ui); letter-spacing: -.01em; overflow: hidden; text-overflow: ellipsis; }
.dk-card-nm i { font: 400 14px var(--ui); font-style: normal; color: rgba(255, 255, 255, .55); overflow: hidden; text-overflow: ellipsis; }
.dk-card-st { display: inline-flex; align-items: center; gap: 7px; font: 500 14px var(--ui); color: rgba(255, 255, 255, .72); white-space: nowrap; }
.dk-card-st svg { width: 17px; height: 14px; fill: none; stroke: #FFFFFF; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
/* the pen, lighter so it reads on black */
.dk-card .dk-grade { position: relative; flex: none; color: #FF6A5E; }
.dk-card .dk-grade.dk-pass { color: #3DD68C; }
.dk-card .dk-grade.dk-empty { color: rgba(255, 255, 255, .45); }
.dk-card .dk-grade b { transform: none; font-weight: 600; }
.dk-card.dk-front .dk-card-top { height: 104px; align-items: flex-end; }
.dk-card.dk-front .dk-card-nm { flex-direction: column; gap: 4px; align-self: flex-end; }
.dk-card.dk-front .dk-card-nm b { font-size: 28px; letter-spacing: -.02em; }
.dk-card.dk-front .dk-card-nm i { font-size: 15px; }
.dk-card.dk-front .dk-grade { align-self: center; margin-top: 30px; }
.dk-open { position: absolute; right: 22px; top: 16px; font: 500 13px var(--ui); color: rgba(255, 255, 255, .5); }
.dk-track { display: grid; grid-template-columns: repeat(3, 1fr); margin: 30px 0 26px; animation: dk-rise .45s cubic-bezier(.2, .8, .2, 1) both; }
.dk-track > span { position: relative; padding-top: 22px; font: 500 13.5px var(--ui); color: rgba(255, 255, 255, .42); }
.dk-track > span::before { content: ""; position: absolute; top: 4px; left: 10px; right: -10px; height: 2px; background: rgba(255, 255, 255, .16); }
.dk-track > span:last-child::before { display: none; }
.dk-track > span::after { content: ""; position: absolute; top: 0; left: 0; width: 10px; height: 10px; border-radius: 50%; background: rgba(255, 255, 255, .16); }
.dk-track > span.dk-did { color: rgba(255, 255, 255, .85); }
.dk-track > span.dk-did::before, .dk-track > span.dk-did::after { background: #FFFFFF; }
.dk-track > span.dk-next { color: #FFFFFF; font-weight: 600; }
.dk-track > span.dk-next::after { top: -1px; left: -1px; width: 12px; height: 12px; background: none; border: 1.5px dashed #FFFFFF; animation: dk-breathe 2.4s ease-in-out infinite; }
.dk-track small { display: block; margin-top: 2px; font: 400 12.5px var(--ui); color: rgba(255, 255, 255, .45); }
@keyframes dk-breathe { 50% { transform: scale(1.25); } }
@keyframes dk-rise { from { opacity: 0; transform: translateY(6px); } }
@media (max-width: 640px) {
  .dk-wallet { margin-top: 8px; }
  .dk-wl-hd h1 { font-size: 25px; }
  .dk-wl-hd .dk-kbd { display: none; }
  .dk-wl-first { padding-top: 40px; } .dk-wl-first .dk-band { min-width: 0; width: 100%; }
  .dk-card { padding: 0 18px; }
  .dk-card-nm i, .dk-card-st span, .dk-track small { display: none; }
  .dk-card.dk-front .dk-card-nm i { display: block; font-size: 14px; }
  .dk-card.dk-front .dk-card-nm b { font-size: 23px; }
  .dk-track > span { font-size: 12.5px; }
  .dk-btn small { display: inline; }
}
/* ================= ONBOARDING: a posting waiting for its resume ================= */
.dk-grade.dk-empty { color: var(--pencil); }
.dk-grade.dk-empty path { stroke-dasharray: 5 7; stroke-width: 1.6; animation: none; }
.dk-progress { position: absolute; left: 22px; right: 22px; bottom: 6px; height: 2px; border-radius: 2px; background: rgba(13, 14, 16, .1); overflow: hidden; }
.dk-progress::after { content: ""; display: block; height: 100%; width: 0; background: var(--ink); animation: dk-grow 20s cubic-bezier(.2, .6, .1, 1) forwards; }
@keyframes dk-grow { to { width: 94%; } }
@keyframes dk-fade { from { opacity: 0; } }
/* which resume it was matched with; a glass menu when there is more than one */
.dk-with { position: relative; margin-top: 12px; font-size: 14px; color: var(--ink-3); }
.dk-with b { color: var(--ink); font-weight: 500; }
.dk-with > button { font: 500 14px var(--ui); color: var(--ink); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-decoration-color: var(--slot); text-underline-offset: 4px; }
.dk-with > button::after { content: " ▾"; font-size: 11px; color: var(--ink-3); }
.dk-pick { position: absolute; z-index: 25; top: calc(100% + 10px); left: 0; width: 330px; padding: 6px; border-radius: 18px; display: grid; background: rgba(255, 255, 255, .55); -webkit-backdrop-filter: blur(22px) saturate(1.9); backdrop-filter: blur(22px) saturate(1.9); box-shadow: inset 0 1px 1px rgba(255, 255, 255, .95), inset 0 0 0 1px rgba(255, 255, 255, .55), 0 0 0 .5px rgba(13, 14, 16, .16), 0 18px 40px -16px rgba(13, 14, 16, .35); animation: dk-rise .25s cubic-bezier(.2, .8, .2, 1); }
.dk-pick button { display: flex; align-items: center; gap: 12px; width: 100%; padding: 9px 10px; border: 0; border-radius: 12px; background: none; text-align: left; cursor: pointer; font: 500 14px var(--ui); color: var(--ink); }
.dk-pick button:hover:not(:disabled) { background: rgba(255, 255, 255, .75); }
.dk-pick button:disabled { cursor: default; }
.dk-pick .dk-pg { width: 28px; height: 40px; flex: none; background: #FFFFFF; box-shadow: var(--sheet-sh); border-radius: 1px; padding: 5px 4px; display: grid; gap: 3px; align-content: start; }
.dk-pick .dk-pg i { height: 2px; background: #D9DBDF; } .dk-pick .dk-pg i:first-child { height: 2.5px; width: 60%; background: #9EA2A9; }
.dk-pick button { min-width: 0; overflow: hidden; }
.dk-pick button > span:nth-child(2) { display: block; flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-pick button > span:nth-child(2) small { overflow: hidden; text-overflow: ellipsis; }
.dk-pick .dk-ok { flex: none; }
.dk-pick small { display: block; font-weight: 400; font-size: 12.5px; color: var(--ink-3); }
.dk-pick .dk-ok { font-size: 15px; }
.dk-pick > small { display: block; padding: 6px 10px 4px; font-size: 12.5px; color: var(--ink-3); }
.dk-pick > small.dk-pen { color: var(--pen); }
@media (max-width: 640px) {
  .dk-pick { position: fixed; top: auto; left: 10px; right: 10px; bottom: 110px; width: auto; }
}
/* ================= LETTERS: every line has a source ================= */
.dk-deck .dk-leaf .dk-band { position: relative; margin: -50px 0 0 -12px; }
.dk-deck .dk-leaf .dk-slot { display: block; aspect-ratio: 210 / 297; }
/* a marker stroke along the lower half of the line: yours, without shouting */
.dk-lpage .dk-doc.dk-letter mark { background: linear-gradient(transparent 52%, rgba(255, 225, 77, .85) 52%, rgba(255, 225, 77, .85) 94%, transparent 94%); color: inherit; padding: 0 1px; }
.dk-red { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-skip-ink: none; }
.dk-lmargin { padding-top: 0; }
.dk-key { display: flex; flex-wrap: wrap; gap: 6px 18px; font: 400 13px var(--ui); color: var(--ink-3); }
.dk-key span { display: inline-flex; align-items: center; gap: 7px; }
.dk-key .dk-ky::before { content: ""; width: 16px; height: 9px; border-radius: 1px; background: var(--hl); }
.dk-key .dk-kr::before { content: "~~~"; font: 700 11px/1 var(--ui); letter-spacing: -2px; color: var(--pen); }
.dk-lgrp { position: absolute; left: 0; right: 0; display: grid; gap: 8px; transition: top .3s; }
.dk-lgrp .dk-strip { transform: none; font-size: 13px; }
.dk-lgrp .dk-strip:nth-child(even) { transform: rotate(.35deg); }
.dk-rednote { margin: 2px 0 0; font: 500 13.5px/1.4 var(--ui); color: var(--pen); }
.dk-rednote b { font-weight: 600; }
.dk-rednote b::before { content: "“"; } .dk-rednote b::after { content: "”"; }
.dk-lgap { position: absolute; left: 0; right: 0; margin: 0; padding-left: 26px; font: 400 13.5px/1.4 var(--ui); color: var(--ink-2); transition: top .3s; }
.dk-lgap::before { content: ""; position: absolute; left: 0; top: .7em; width: 18px; border-top: 1px solid var(--pencil); }
/* narrow: the letter reflows to reading size; its sources sit under each paragraph */
.dk-pagebox > .dk-page.dk-reflow { zoom: 1; width: 100%; max-width: 680px; }
.dk-reflow .dk-doc.dk-letter { font: 400 16px/1.62 var(--doc); padding: 34px 30px 40px; }
.dk-reflow .dk-doc.dk-letter p { margin-bottom: 16px; }
.dk-reflow .dk-doc.dk-letter .dk-from b { font-size: 21px; }
.dk-reflow .dk-doc.dk-letter .dk-from span { font-size: 13px; }
.dk-reflow .dk-doc.dk-letter .dk-from { margin-bottom: 24px; } .dk-reflow .dk-doc.dk-letter .dk-date { margin-bottom: 20px; font-size: 14px; }
.dk-inline { display: grid; gap: 8px; margin: -8px 0 20px; font-family: var(--ui); }
.dk-inline[open] { padding-left: 14px; border-left: 2px solid var(--hl); }
.dk-inline summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; font: 500 13px var(--ui); color: var(--ink-3); }
.dk-inline summary::-webkit-details-marker { display: none; }
.dk-inline summary::before { content: ""; width: 14px; height: 8px; border-radius: 1px; background: var(--hl); }
.dk-inline summary::after { content: "›"; font-size: 15px; transition: transform .2s; }
.dk-inline[open] summary { margin-bottom: 8px; } .dk-inline[open] summary::after { transform: rotate(90deg); }
.dk-inline .dk-strip + .dk-strip { margin-top: 8px; }
.dk-inline-red { margin-top: -10px; }
&.dk-narrow .dk-deck { gap: 26px 40px; }
&.dk-narrow .dk-deck .dk-leaf .dk-band { width: auto; max-width: 128px; margin-left: -8px; }
.dk-inline .dk-strip { transform: none; box-shadow: 0 0 0 1px rgba(0, 0, 0, .06); font-size: 13px; }
.dk-inline .dk-rednote { font-size: 13.5px; }
.dk-start { display: inline-flex; }
.dk-lpage.dk-editable { cursor: text; }
.dk-lpage.dk-editable:hover { box-shadow: var(--sheet-sh), 0 0 0 1px rgba(13, 14, 16, .12); }
.dk-lpage.dk-editing p[data-edit] { outline: none; border-radius: 2px; transition: background .2s; }
.dk-lpage.dk-editing p[data-edit]:hover { background: rgba(13, 14, 16, .025); }
.dk-lpage.dk-editing p[data-edit]:focus { background: rgba(255, 225, 77, .12); box-shadow: -10px 0 0 rgba(255, 225, 77, .12), 10px 0 0 rgba(255, 225, 77, .12); }
.dk-rows .dk-err { color: var(--pen); font-size: 12.5px; }
@media (max-width: 640px) {
  .dk-reflow .dk-doc.dk-letter { padding: 24px 18px 30px; font-size: 15.5px; }
}

/* ================= A JOB: one sheet =================
   The screen is your resume; the job is a black band clipped to it. Their asks sit in the
   margin, each tied by a pencil thread to the line that answers it. The letter is the sheet
   beneath. In the letter, a yellow phrase opens the page onto the resume line it came from. */
.dk-backbtn { justify-self: start; display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px 0 13px; border-radius: 999px; font: 500 15px var(--ui); color: var(--ink); text-decoration: none; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), 0 8px 20px -14px rgba(0, 0, 0, .35); }
.dk-backbtn svg { width: 9px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
&.dk-onejob .dk-desk { padding-top: 34px; }
.dk-one { position: relative; display: grid; grid-template-columns: 330px auto; column-gap: 64px; justify-content: center; align-items: start; padding-top: 26px; }
.dk-one:not(.dk-n):not(.dk-chipsup) { padding-right: 150px; }
.dk-threads { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 6; pointer-events: none; overflow: visible; }
.dk-threads path { fill: none; stroke: var(--pencil); stroke-width: 1; opacity: .6; transition: opacity .25s, stroke .25s; }
.dk-threads circle { fill: var(--pencil); opacity: .8; }
.dk-threads g { transition: opacity .25s; }
.dk-threads g.dk-hot path { stroke: var(--ink); stroke-width: 1.4; opacity: 1; }
.dk-threads g.dk-hot circle { fill: var(--ink); }
.dk-threads g.dk-dim { opacity: .18; }

/* the margin */
.dk-marg { position: relative; min-width: 0; }
.dk-verdict h2 { font: 650 27px/1.16 var(--ui); letter-spacing: -.025em; text-wrap: balance; }
.dk-verdict h2.dk-err { color: var(--pen); }
.dk-vsub { margin-top: 10px !important; font-size: 15px; line-height: 1.45; color: var(--ink-3); }
.dk-misses { display: grid; gap: 16px; margin-top: 22px; }
.dk-ask2 { font: 400 15px/1.42 var(--ui); color: var(--ink); }
.dk-ask2 q { quotes: none; text-wrap: pretty; }
.dk-ask2 q::before { content: "“"; color: var(--ink-3); margin-left: -.42em; }
.dk-ask2 q::after { content: "”"; color: var(--ink-3); }
.dk-nt2 { display: block; margin-top: 3px; font-size: 13.5px; line-height: 1.4; color: var(--ink-3); }
.dk-nt2.dk-pen { color: var(--pen); }
.dk-loose q { color: var(--ink-2); }
.dk-tied { position: absolute; left: 0; right: 0; cursor: pointer; transition: top .35s cubic-bezier(.2, .8, .2, 1), opacity .25s; }
.dk-tied .dk-q { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; padding-left: .42em; margin-left: -.42em; }
.dk-tied.dk-hot .dk-q { -webkit-line-clamp: unset; }
.dk-tied.dk-dim { opacity: .38; }
.dk-tied .dk-nt2 { display: none; }
.dk-tied.dk-hot .dk-nt2 { display: block; }
.dk-doc .dk-hot { background: rgba(255, 225, 77, .26); box-shadow: 0 0 0 3px rgba(255, 225, 77, .26); border-radius: 2px; transition: background .25s; }
/* narrow: what they ask sits just above the line that answers it */
.dk-they { display: grid; gap: 4px; margin: calc(2 * var(--mm)) 0 calc(1 * var(--mm)); padding-left: 10px; border-left: 2px solid var(--hl); font: 400 13px/1.4 var(--ui); color: var(--ink-3); }
.dk-they q { quotes: none; color: var(--ink); }
.dk-doc li.dk-pre { padding-left: 0; list-style: none; }
.dk-doc li.dk-pre::before { content: none; }
.dk-lnote { position: absolute; left: 0; right: 0; margin: 0; padding-left: 26px; font: 400 14px/1.45 var(--ui); color: var(--ink-2); transition: top .35s cubic-bezier(.2, .8, .2, 1), opacity .25s; }
.dk-lnote::before { content: ""; position: absolute; left: 0; top: .72em; width: 18px; border-top: 1px solid var(--pencil); }
.dk-lnote.dk-off { opacity: 0; }
.dk-seenote { position: absolute; left: 0; right: 0; margin: 0; padding-left: 26px; font: 500 14px/1.4 var(--ui); color: var(--ink); opacity: 0; transition: opacity .25s; }
.dk-seenote::before { content: ""; position: absolute; left: 0; top: .48em; width: 18px; height: 9px; border-radius: 1px; background: var(--hl); }
.dk-seenote small { display: block; font-weight: 400; font-size: 13px; color: var(--ink-3); }
.dk-seenote.dk-on { opacity: 1; }
.dk-tip { position: absolute; z-index: 5; left: 0; right: -24px; display: flex; gap: 12px; align-items: flex-start; padding: 14px 40px 14px 14px; border-radius: 18px; font: 400 14px/1.45 var(--ui); color: var(--ink-2); background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); animation: dk-rise .45s .6s cubic-bezier(.2, .8, .2, 1) both; }
.dk-tip b { display: block; margin-bottom: 1px; font-size: 15px; font-weight: 600; color: var(--ink); }
.dk-ti { flex: none; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--hl); }
.dk-ti svg { width: 18px; height: 18px; fill: none; stroke: var(--ink); stroke-width: 1.8; stroke-linecap: round; }
.dk-tip > button { position: absolute; top: 8px; right: 10px; width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--btn2); font: 500 15px/1 var(--ui); color: var(--ink-3); cursor: pointer; }

/* the stack */
.dk-stk { position: relative; min-width: 0; }
.dk-zoom { position: relative; width: calc(210 * var(--mm)); }
.dk-front { position: relative; z-index: 2; }
&.dk-onejob .dk-front > .dk-page { animation: dk-swapin .5s cubic-bezier(.2, .8, .2, 1); }
@keyframes dk-swapin { from { transform: translate(26px, 26px) rotate(.6deg); } }
.dk-band.dk-clip { position: absolute; z-index: 7; top: -19px; left: 40px; flex-direction: row; align-items: center; gap: 12px; padding: 10px 16px; max-width: calc(100% - 80px); white-space: nowrap; }
.dk-band.dk-clip b { font-size: 15px; } .dk-band.dk-clip i { font-size: 13px; }
.dk-tick svg { display: block; width: 18px; height: 15px; fill: none; stroke: #FFFFFF; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 40; animation: dk-tick .5s .2s both; }
@keyframes dk-tick { from { stroke-dashoffset: 40; } }
.dk-gbtn { position: absolute; z-index: 3; top: 28px; right: 34px; padding: 0; border: 0; background: none; cursor: pointer; }
.dk-gbtn .dk-grade { position: relative; }
.dk-origlbl { position: absolute; z-index: 3; top: 36px; left: 50%; transform: translateX(-50%); padding: 4px 11px; border-radius: 999px; font: 500 12.5px var(--ui); color: var(--ink-2); background: rgba(13, 14, 16, .06); }
.dk-holdable { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.dk-fresh .dk-chg { animation: dk-ink .8s cubic-bezier(.2, .8, .2, 1) both; }
.dk-fresh .dk-chg::after { transform-origin: top; animation: dk-bar .6s .35s cubic-bezier(.2, .8, .2, 1) both; }
@keyframes dk-ink { from { opacity: 0; filter: blur(2.5px); } }
@keyframes dk-bar { from { transform: scaleY(0); } }

/* the sheet underneath: it shows, and it says what it is */
.dk-under2 { position: absolute; z-index: 1; left: 0; right: 0; top: 0; height: 100%; overflow: hidden; background: #FFFFFF; border-radius: 2px; box-shadow: var(--sheet-sh); transform: translate(30px, 30px) rotate(.7deg); transform-origin: 0 0; transition: transform .5s cubic-bezier(.2, .8, .2, 1), background .3s; cursor: pointer; }
.dk-under2:hover, .dk-stk:has(.dk-ulab:hover) .dk-under2 { transform: translate(40px, 40px) rotate(1.1deg); }
.dk-under2.dk-dash { background: rgba(255, 255, 255, .55); box-shadow: none; outline: 2px dashed var(--slot); outline-offset: -2px; }
.dk-under2.dk-see, .dk-under2.dk-see:hover { transform: none; cursor: default; background: #F7F7F4; }
.dk-under2.dk-gone { opacity: 0; transition: opacity .2s; }
.dk-uin { transition: transform .5s cubic-bezier(.2, .8, .2, 1); }
.dk-under2 .dk-doc { background: transparent; }
.dk-see .dk-doc, .dk-see .dk-doc * { color: rgba(34, 34, 34, .13) !important; border-color: rgba(13, 14, 16, .04) !important; }
.dk-see .dk-doc .dk-hot, .dk-see .dk-doc .dk-hot * { color: #111111 !important; }
.dk-see .dk-doc .dk-hot { width: fit-content; max-width: 100%; background: linear-gradient(transparent 6%, #FFE14D 6%, #FFE14D 94%, transparent 94%) content-box; box-shadow: none; }
.dk-see .dk-doc .dk-chg::after { display: none; }
.dk-chips { display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 34px; }
.dk-chips.dk-side { position: absolute; z-index: 3; left: calc(100% + 44px); top: 46px; flex-direction: column; align-items: flex-start; margin: 0; }
.dk-glass { display: inline-flex; align-items: center; gap: 7px; height: 36px; padding: 0 15px 0 11px; border: 0; border-radius: 999px; font: 500 13.5px var(--ui); color: var(--ink-2); white-space: nowrap; cursor: pointer; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), 0 8px 20px -14px rgba(0, 0, 0, .35); transition: transform .3s cubic-bezier(.2, .8, .2, 1), color .2s; -webkit-user-select: none; user-select: none; }
.dk-glass svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; }
.dk-holdc.dk-on { color: var(--ink); background: #FFFFFF; }
.dk-ulab:hover { transform: translateX(3px); }
.dk-ulab.dk-next { color: var(--ink); font-weight: 600; }
.dk-ulab.dk-next::after { content: ""; width: 7px; height: 7px; margin-left: 2px; border-radius: 50%; border: 1.5px dashed var(--ink); animation: dk-breathe 2.4s ease-in-out infinite; }
.dk-gpop { position: absolute; z-index: 9; top: 120px; right: 0; width: 320px; padding: 16px 18px 14px; border-radius: 20px; font-size: 14px; background: rgba(255, 255, 255, .62); -webkit-backdrop-filter: blur(22px) saturate(1.9); backdrop-filter: blur(22px) saturate(1.9); box-shadow: inset 0 1px 1px rgba(255, 255, 255, .95), inset 0 0 0 1px rgba(255, 255, 255, .55), 0 0 0 .5px rgba(13, 14, 16, .16), 0 18px 40px -16px rgba(13, 14, 16, .35); animation: dk-rise .25s cubic-bezier(.2, .8, .2, 1); }
.dk-gpop > b { font: 600 16px var(--ui); }
.dk-gpop > p { margin-top: 4px; line-height: 1.4; color: var(--ink-3); }
.dk-gpop .dk-with { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); }
.dk-pick.dk-pick-in { left: -18px; }

/* the letter: marks you can open, and the page that opens */
.dk-lpage mark[data-m] { cursor: pointer; transition: background .25s; }
.dk-lpage mark[data-m]:hover, .dk-lpage mark.dk-act { background: linear-gradient(transparent 52%, #FFE14D 52%, #FFE14D 94%, transparent 94%); }
.dk-stk:has(.dk-slit) .dk-lpage mark:not(.dk-act) { background: linear-gradient(transparent 52%, rgba(255, 225, 77, .3) 52%, rgba(255, 225, 77, .3) 94%, transparent 94%); }
.dk-lpage .dk-red[data-m] { cursor: pointer; }
.dk-lpage .dk-red.dk-act { color: var(--pen); }
/* the open line's pen stroke hangs below its line: only the upper half draws it */
.dk-lower .dk-red.dk-act { text-decoration-color: transparent; }
.dk-stk:has(.dk-slit) .dk-inline-red { visibility: hidden; }
&.dk-onejob .dk-page.dk-lower { position: absolute; z-index: 2; top: 0; left: 0; right: 0; margin: 0; animation: none; transition: transform .46s cubic-bezier(.3, 1.22, .42, 1); }
.dk-lower * { animation: none !important; }
.dk-slit { position: absolute; z-index: 1; left: 0; right: 0; pointer-events: none; opacity: 0; transition: opacity .25s .08s; background: linear-gradient(rgba(13, 14, 16, .17), rgba(13, 14, 16, 0) 13px), linear-gradient(to top, rgba(13, 14, 16, .07), rgba(13, 14, 16, 0) 7px); }
.dk-slit.dk-on { opacity: 1; }
.dk-slit.dk-void span { position: absolute; inset: 11px 72px; display: grid; place-items: center; border: 1.5px dashed var(--pen); border-radius: 6px; font: 500 14px var(--ui); color: var(--pen); }
.dk-marg.dk-seeing .dk-lnote { opacity: 0; }
.dk-lskel { background: #FBFBFA; box-shadow: none; outline: 2px dashed var(--slot); outline-offset: -2px; }
.dk-lskel .dk-lns { display: grid; gap: calc(3 * var(--mm)); margin: 0 0 calc(7 * var(--mm)); }
.dk-lskel .dk-lns i { display: block; height: calc(2.2 * var(--mm)); border-radius: 99px; background: rgba(13, 14, 16, .08); }
.dk-lskel.dk-writing .dk-lns i { background: linear-gradient(90deg, rgba(13, 14, 16, .07) 0%, rgba(13, 14, 16, .15) 40%, rgba(13, 14, 16, .07) 80%) 0 0 / 300% 100%; animation: dk-shimmer 1.6s linear infinite; }
.dk-lskel .dk-sig { color: #9A9EA6; }
.dk-chipm { flex: none; display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border: 0; border-radius: 999px; font: 500 14px var(--ui); color: var(--ink); background: var(--btn2); cursor: pointer; }
.dk-chipm svg { width: 10px; height: 6px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.dk-tmenu { position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translateX(-50%); display: grid; gap: 6px; padding: 12px 14px; border-radius: 18px; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); animation: dk-rise .25s cubic-bezier(.2, .8, .2, 1); }
.dk-pill.dk-nudge { animation: dk-nudge .5s cubic-bezier(.3, 1.4, .5, 1); }
@keyframes dk-nudge { 35% { transform: translate(-50%, -8px); } 70% { transform: translate(-50%, 2px); } }

/* narrow: the margin folds into the page, and the page reflows to reading size */
.dk-one.dk-n { grid-template-columns: minmax(0, 1fr); row-gap: 14px; max-width: 720px; margin: 0 auto; padding-top: 4px; }
.dk-n .dk-zoom { width: 100%; }
.dk-n .dk-page { width: 100%; }
.dk-n .dk-rpage .dk-doc, .dk-n .dk-under2 .dk-doc, .dk-n .dk-lskel .dk-doc { --mm: 4.1px; --pt: 1.46px; min-height: 0; padding: 34px 32px 40px; }
.dk-n .dk-doc .dk-chg::after { left: -14px; }
.dk-n .dk-doc .dk-nm, .dk-n .dk-doc .dk-ln.dk-lname { font-size: 27px; line-height: 1.2; }
.dk-n .dk-doc .dk-row { flex-wrap: wrap; column-gap: 12px; }
.dk-n .dk-band.dk-clip { left: 18px; top: -17px; max-width: calc(100% - 36px); }
.dk-n .dk-band.dk-clip i { overflow: hidden; text-overflow: ellipsis; }
.dk-n .dk-gbtn { top: 18px; right: 14px; }
.dk-n .dk-verdict h2 { font-size: 24px; }
.dk-n .dk-tip { position: relative; right: 0; margin-top: 18px; }
.dk-n .dk-under2 { transform: translate(16px, 20px) rotate(.6deg); }
.dk-n .dk-under2:hover, .dk-n .dk-stk:has(.dk-ulab:hover) .dk-under2 { transform: translate(20px, 26px) rotate(.8deg); }
.dk-n .dk-under2.dk-see { transform: none; }
.dk-one.dk-chipsup .dk-gpop { top: 150px; }
@media (max-width: 640px) {
  .dk-one.dk-n { padding-top: 0; }
  .dk-n .dk-rpage .dk-doc, .dk-n .dk-under2 .dk-doc, .dk-n .dk-lskel .dk-doc { --mm: 4.35px; --pt: 1.55px; padding: 30px 20px 34px 24px; }
  .dk-n .dk-doc .dk-row { flex-direction: column; }
  .dk-n .dk-doc .dk-nm, .dk-n .dk-doc .dk-ln.dk-lname { font-size: 25px; }
  .dk-n .dk-band.dk-clip b { font-size: 14px; } .dk-n .dk-band.dk-clip i { display: none; }
  .dk-n .dk-gbtn .dk-grade { width: 70px; height: 56px; } .dk-n .dk-gbtn .dk-grade b { font-size: 26px; }
  .dk-n .dk-gbtn .dk-was { left: -36px; font-size: 18px; }
  .dk-n .dk-under2 { transform: translate(10px, 14px) rotate(.6deg); }
  .dk-n .dk-verdict h2 { font-size: 22px; }
  .dk-chips { margin-bottom: 30px; }
  .dk-gpop { right: 0; left: 0; width: auto; }
  .dk-slit.dk-void span { inset: 10px 18px; }
  .dk-backbtn { height: 36px; font-size: 15px; }
}
/* the match, before it is back: the posting distils in the margin */
.dk-vstat { display: flex; align-items: center; gap: 10px; margin-top: 14px; font: 500 13.5px var(--ui); color: var(--ink-3); }
.dk-vstat i { flex: none; width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--pencil); border-top-color: transparent; animation: dk-spin .9s linear infinite; }
@keyframes dk-spin { to { transform: rotate(360deg); } }
.dk-verdict h2 { transition: color .3s; }
.dk-post { position: relative; margin-top: 22px; font: 400 13px/1.5 var(--ui); color: var(--ink-3); }
.dk-pl { overflow: hidden; max-height: 140px; margin: 0 0 6px; overflow-wrap: anywhere; transition: max-height .7s cubic-bezier(.2, .8, .2, 1), opacity .45s, margin .7s cubic-bezier(.2, .8, .2, 1), font-size .6s cubic-bezier(.2, .8, .2, 1), color .5s; }
.dk-pl.dk-co { font: 600 15px/1.35 var(--ui); color: var(--ink); }
.dk-pl.dk-h { margin-top: 12px; font-weight: 600; color: var(--ink-2); }
.dk-pl.dk-li, .dk-pl.dk-da { position: relative; padding-left: 14px; }
.dk-pl.dk-li::before, .dk-pl.dk-da::before { content: "•"; position: absolute; left: 2px; top: 0; }
.dk-pl .dk-q { quotes: none; }
.dk-distil .dk-pl:not(.dk-da) { max-height: 0; margin: 0; opacity: 0; }
.dk-distil .dk-pl.dk-da { padding-left: 0; margin: 0 0 14px; font: 500 15.5px/1.42 var(--ui); color: var(--ink); overflow: visible; }
.dk-distil .dk-pl.dk-da::before { content: none; }
.dk-distil .dk-da .dk-q::before { content: "“"; margin-left: -.42em; color: var(--pencil); }
.dk-distil .dk-da .dk-q::after { content: "”"; color: var(--pencil); }
.dk-post.dk-flat .dk-pl:nth-child(n + 14) { display: none; }
.dk-cut { position: absolute; left: 0; right: 0; bottom: 0; height: 120px; background: linear-gradient(rgba(243, 244, 241, 0), var(--desk)); pointer-events: none; }
.dk-post:not(.dk-flat) { max-height: 64vh; overflow: hidden; }
.dk-post.dk-distil { max-height: none; overflow: visible; }
/* shared words: a highlighter sweep, on both sides at once */
.dk-post mark, .dk-unlit .dk-doc mark { color: inherit; padding: 0 1px; background-color: transparent; background-repeat: no-repeat; background-size: 0% 100%; transition: background-size .5s cubic-bezier(.2, .8, .2, 1); }
.dk-post mark { background-image: linear-gradient(transparent 54%, var(--hl) 54%, var(--hl) 94%, transparent 94%); }
.dk-unlit .dk-doc mark { background-image: linear-gradient(transparent 10%, #FFE14D 10%, #FFE14D 92%, transparent 92%); padding: 0 2px; }
.dk-post mark.dk-on, .dk-unlit .dk-doc mark.dk-on { background-size: 100% 100%; }
/* the grade waits in pencil */
.dk-grade.dk-pencil { color: var(--pencil); opacity: .6; }
.dk-grade.dk-pencil path { stroke-width: 1.6; stroke-dasharray: 2.5 4; animation: none; }
.dk-grade.dk-pencil b { font-size: 24px; color: var(--pencil); font-weight: 500; }
/* the sheet: blank while the resume is fetched, an empty dashed page when there is none */
.dk-page.dk-blank, .dk-page.dk-empty { aspect-ratio: 210 / 297; }
.dk-page.dk-empty { display: grid; place-items: start center; padding-top: 250px; text-align: center; background: rgba(255, 255, 255, .5); box-shadow: none; outline: 2px dashed var(--slot); outline-offset: -2px; transition: background .3s, outline-color .3s, box-shadow .3s; }
.dk-page.dk-empty.dk-over { background: #FFFFFF; outline: 2px solid rgba(13, 14, 16, .55); box-shadow: 0 0 0 8px rgba(255, 225, 77, .35); }
.dk-page.dk-empty.dk-no { animation: dk-shake .45s cubic-bezier(.2, .8, .2, 1); outline-color: var(--pen); }
@keyframes dk-shake { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(6px); } }
.dk-dropin { display: grid; justify-items: center; gap: 10px; padding: 0 30px; }
.dk-dropin b { font: 600 22px/1.2 var(--ui); letter-spacing: -.02em; color: var(--ink); }
.dk-dropin > span:last-child { max-width: 300px; font-size: 15px; line-height: 1.45; color: var(--ink-3); }
.dk-mdoc { position: relative; width: 64px; height: 80px; margin-bottom: 8px; border-radius: 4px; background: #FFFFFF; box-shadow: var(--sheet-sh); }
.dk-mdoc i { position: absolute; left: 12px; height: 4px; border-radius: 2px; background: rgba(13, 14, 16, .1); }
.dk-over .dk-mdoc { animation: dk-bob 1s cubic-bezier(.2, .8, .2, 1) infinite alternate; }
@keyframes dk-bob { to { transform: translateY(-8px) rotate(-3deg); } }
.dk-inking .dk-doc > * { animation: dk-ink .55s cubic-bezier(.2, .8, .2, 1) both; }
.dk-inkdoc { min-height: calc(297 * var(--mm)); display: grid; align-content: start; gap: 11px; }
.dk-inkdoc i { display: block; height: 9px; border-radius: 3px; background: linear-gradient(90deg, rgba(13, 14, 16, .05), rgba(13, 14, 16, .1), rgba(13, 14, 16, .05)); background-size: 200% 100%; animation: dk-shimmer 1.4s linear infinite; }
.dk-inkdoc i:first-child { height: 22px; margin-bottom: 8px; }
.dk-inkdoc i.dk-gap { margin-top: 16px; }
/* loose threads: asks waiting for lines */
.dk-threads circle.dk-open { fill: none; stroke: var(--pencil); stroke-width: 1; opacity: .8; }
.dk-threads.dk-loose path { opacity: .6; }
.dk-threads.dk-taut path { opacity: .75; }
.dk-matching:not(.dk-still) .dk-band.dk-clip { animation: dk-bandin .6s cubic-bezier(.2, .8, .2, 1) both; }
@keyframes dk-bandin { from { opacity: 0; transform: translateY(36px); } }
&.dk-onejob .dk-still .dk-front > .dk-page { animation: none; }
/* the match is back: the asks land, the threads tie, the grade is circled */
&.dk-onejob .dk-arrive .dk-front > .dk-page { animation: none; }
.dk-arrive .dk-tied { animation: dk-land .62s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(var(--k, 0) * 45ms); }
@keyframes dk-land { from { opacity: 0; transform: translateY(-16px); } }
.dk-arrive .dk-misses > .dk-ask2 { animation: dk-land .55s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(.1s + var(--k, 0) * 60ms); }
.dk-arrive .dk-threads path { stroke-dasharray: 1; animation: dk-thread .7s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(.5s + var(--k, 0) * 80ms); }
.dk-arrive .dk-threads circle { animation: dk-fade .25s both; animation-delay: calc(1.1s + var(--k, 0) * 80ms); }
@keyframes dk-thread { from { stroke-dashoffset: 1; } }
.dk-n .dk-page.dk-blank, .dk-n .dk-page.dk-empty { aspect-ratio: auto; min-height: 520px; }
.dk-n .dk-page.dk-empty { padding-top: 120px; }
@media (max-width: 640px) { .dk-dropin b { font-size: 20px; } .dk-n .dk-page.dk-empty { min-height: 440px; padding-top: 100px; } }
/* ================= LETTERS: a folder of tabs ================= */
&.dk-inletters .dk-desk { padding-top: 64px; }
.dk-ftabs { position: absolute; z-index: 0; top: -27px; left: 40px; right: 16px; display: flex; gap: 6px; align-items: flex-start; }
.dk-ftabs:has(.dk-fmenu) { z-index: 8; }
.dk-ftab { flex: none; height: 46px; display: inline-flex; align-items: flex-start; gap: 8px; padding: 9px 15px 0; border: 0; border-radius: 10px 10px 0 0; background: #2A2B30 linear-gradient(180deg, rgba(255, 255, 255, .08), rgba(255, 255, 255, 0)); color: rgba(255, 255, 255, .78); font: 600 14px var(--ui); letter-spacing: -.01em; white-space: nowrap; cursor: pointer; box-shadow: 0 -6px 14px -10px rgba(0, 0, 0, .4); transition: transform .3s cubic-bezier(.2, .8, .2, 1), background-color .2s, color .2s; }
.dk-ftab:hover, .dk-ftab:focus-visible { transform: translateY(-6px); background-color: #0D0E10; color: #FFFFFF; }
.dk-ftab[hidden] { display: none; }
.dk-ftab .dk-rd { flex: none; width: 7px; height: 7px; margin-top: 6px; border-radius: 50%; background: #FF6A5E; }
.dk-ftab.dk-none { background: rgba(255, 255, 255, .55); color: var(--ink-3); box-shadow: none; outline: 1.5px dashed var(--slot); outline-offset: -1.5px; }
.dk-ftab.dk-none:hover, .dk-ftab.dk-none:focus-visible { background: #FFFFFF; color: var(--ink); }
.dk-ftab.dk-fmore { background: rgba(255, 255, 255, .7); color: var(--ink-2); font-weight: 500; box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .14); }
.dk-fmenu { position: absolute; top: 40px; right: 0; width: 260px; padding: 6px; border-radius: 18px; display: grid; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); animation: dk-pane .25s cubic-bezier(.2, .8, .2, 1); }
.dk-fmenu button { display: grid; gap: 1px; padding: 9px 12px; border: 0; border-radius: 12px; background: none; text-align: left; font: 500 14px var(--ui); color: var(--ink); cursor: pointer; }
.dk-fmenu button:hover { background: rgba(255, 255, 255, .75); }
.dk-fmenu small { font-size: 12.5px; font-weight: 400; color: var(--ink-3); }
&.dk-inletters .dk-front > .dk-page { animation: dk-pull .5s cubic-bezier(.2, .8, .2, 1) both; }
@keyframes dk-pull { from { transform: translateY(-34px) scale(.985); opacity: 0; } }
.dk-lmeta { margin-top: 18px !important; font: 400 14px/1.5 var(--ui); color: var(--ink-3); }
.dk-lmeta span + span::before { content: " · "; }
.dk-lmeta a { display: table; margin-top: 6px; color: var(--ink); font-weight: 500; text-decoration: none; border-bottom: 1px solid var(--slot); }
.dk-band.dk-ghost { background: transparent; color: var(--ink-3); box-shadow: none; outline: 1.5px dashed var(--slot); outline-offset: -1.5px; }
.dk-band.dk-ghost b { color: var(--ink-3); font-weight: 500; }
.dk-page.dk-dashpage { background: rgba(255, 255, 255, .55); }
.dk-n .dk-stk:has(.dk-ghost) { margin-top: 26px; }
/* narrow: the tabs are a row that scrolls, above the page; the open one is black */
.dk-ftabs.dk-frow { position: relative; top: auto; left: auto; right: auto; z-index: 3; margin: 0 -32px 4px; padding: 6px 32px 4px; overflow-x: auto; scrollbar-width: none; flex-wrap: nowrap; }
.dk-ftabs.dk-frow::-webkit-scrollbar { display: none; }
.dk-frow .dk-ftab { height: 38px; padding: 0 14px; align-items: center; border-radius: 999px; background: rgba(13, 14, 16, .07); color: var(--ink-2); box-shadow: none; }
.dk-frow .dk-ftab:hover { transform: none; background-color: rgba(13, 14, 16, .1); color: var(--ink); }
.dk-frow .dk-ftab.dk-on { background: #0D0E10; color: #FFFFFF; }
.dk-frow .dk-ftab.dk-none { background: transparent; }
.dk-frow .dk-ftab.dk-none.dk-on { background: #0D0E10; color: #FFFFFF; outline-color: transparent; }
.dk-frow .dk-ftab .dk-rd { margin-top: 0; }
&.dk-inletters .dk-n .dk-band.dk-clip:not(.dk-ghost) { display: none; }
&.dk-inletters .dk-desk:has(.dk-n) { padding-top: 24px; }
@media (max-width: 640px) { .dk-ftabs.dk-frow { margin: 0 -18px 4px; padding: 6px 18px 4px; } &.dk-inletters .dk-desk:has(.dk-n) { padding-top: 12px; } }
/* the tip: a pencil note in the margin, an arrow to the page */
.dk-one:not(.dk-n) .dk-tip { padding: 0 70px 0 0; right: -64px; border-radius: 0; font-size: 14.5px; color: var(--ink-3); background: none; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
.dk-one:not(.dk-n) .dk-tip .dk-ti { display: none; }
.dk-one:not(.dk-n) .dk-tip b { color: var(--ink-2); }
.dk-one:not(.dk-n) .dk-tip::after { content: ""; position: absolute; right: 2px; top: 4px; width: 60px; height: 24px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 24'%3E%3Cpath d='M2 18 C 18 22, 36 18, 54 8 M46 6 L55 7.5 L50 15' fill='none' stroke='%238A8E96' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat; }
.dk-tip > button { width: auto; height: auto; border-radius: 0; padding: 0; background: none; font: 500 12.5px var(--ui); color: var(--ink-2); text-decoration: underline; text-decoration-color: var(--slot); text-underline-offset: 3px; }
.dk-one:not(.dk-n) .dk-tip > button { top: auto; right: auto; bottom: -26px; left: 0; }
.dk-n .dk-tip { padding-right: 70px; }
.dk-n .dk-tip > button { top: 50%; right: 16px; transform: translateY(-50%); }
/* ================= RESUMES: your resume, with its story ================= */
.dk-ftab em { font: 600 13px var(--ui); font-style: normal; color: #FF6A5E; }
.dk-ftab em.dk-ok { color: #3DD68C; }
.dk-ftab.dk-own { background: #FFFFFF; color: var(--ink); box-shadow: 0 0 0 .5px rgba(13, 14, 16, .14), 0 -2px 8px -4px rgba(0, 0, 0, .15); }
.dk-ftab.dk-own:hover, .dk-ftab.dk-own:focus-visible { background: #FFFFFF; color: var(--ink); }
.dk-ftab.dk-own em { color: var(--pen); } .dk-ftab.dk-own em.dk-ok { color: var(--pass); }
.dk-ftab.dk-add { background: rgba(255, 255, 255, .55); color: var(--ink-3); font-weight: 500; box-shadow: none; outline: 1.5px dashed var(--slot); outline-offset: -1.5px; }
.dk-ftab.dk-add:hover, .dk-ftab.dk-add:focus-visible { background: #FFFFFF; color: var(--ink); }
.dk-fmenu b { display: flex; gap: 8px; align-items: baseline; font-weight: 500; }
.dk-fmenu b em { font: 600 12.5px var(--ui); font-style: normal; color: var(--pen); } .dk-fmenu b em.dk-ok { color: var(--pass); }
.dk-frow .dk-ftab.dk-own { background: #FFFFFF; }
.dk-frow .dk-ftab.dk-own.dk-on { outline: 2px solid var(--ink); outline-offset: 1px; background: #FFFFFF; color: var(--ink); }
.dk-frow .dk-ftab.dk-on em { color: #FF6A5E; } .dk-frow .dk-ftab.dk-on em.dk-ok { color: #3DD68C; }
.dk-frow .dk-ftab.dk-own.dk-on em { color: var(--pen); } .dk-frow .dk-ftab.dk-own.dk-on em.dk-ok { color: var(--pass); }
.dk-frow .dk-ftab.dk-add { background: transparent; }
.dk-band.dk-ptab { background: #FFFFFF; color: var(--ink); box-shadow: 0 10px 20px -14px rgba(0, 0, 0, .45), 0 0 0 .5px rgba(13, 14, 16, .14); }
.dk-band.dk-ptab i { color: var(--ink-3); }
.dk-verdict .dk-ok { color: var(--pass); }
.dk-verdict span.dk-err { color: var(--pen); }
.dk-fn { position: absolute; left: 0; right: 0; font: 400 14.5px/1.42 var(--ui); color: var(--ink-2); transition: top .35s cubic-bezier(.2, .8, .2, 1), opacity .25s; animation: dk-fade .35s both; }
.dk-fn b { display: block; font-weight: 600; color: var(--ink); }
.dk-fn small { display: block; margin-top: 1px; font-size: 13px; color: var(--ink-3); }
.dk-fn.dk-pen b { color: var(--pen); }
.dk-threads.dk-redt path { stroke: var(--pen); opacity: .55; } .dk-threads.dk-redt circle { fill: var(--pen); }
.dk-they.dk-pnote { border-left-color: var(--pencil); color: var(--ink-2); font-weight: 500; }
.dk-they.dk-redn { border-left-color: var(--pen); color: var(--pen); font-weight: 500; }
@media (hover: none) { .dk-holdable { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; } }
.dk-frow .dk-ftab.dk-add.dk-on { background: var(--ink); color: #FFFFFF; outline: 0; }
.dk-rpage.dk-orig { background: #FDFDFB; }
.dk-rhold { position: absolute; z-index: 3; top: 72px; left: calc(100% + 44px); }
.dk-n .dk-rhold { display: none; }
.dk-dots3 { flex: none; width: 46px; height: 46px; border: 0; border-radius: 50%; background: var(--btn2); font: 700 15px/1 var(--ui); letter-spacing: 1px; color: var(--ink-2); cursor: pointer; }
.dk-rmenu { position: fixed; z-index: 40; left: 50%; bottom: 100px; width: 250px; margin-left: 60px; padding: 6px; border-radius: 18px; display: grid; background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); animation: dk-pane .25s cubic-bezier(.2, .8, .2, 1); }
.dk-rmenu a { display: block; padding: 11px 12px; border-radius: 12px; font: 500 14.5px var(--ui); color: var(--ink); text-decoration: none; }
.dk-rmenu a:hover { background: rgba(255, 255, 255, .75); }
.dk-rmenu button { padding: 11px 12px; border: 0; border-radius: 12px; background: none; text-align: left; font: 500 14.5px var(--ui); color: var(--ink); cursor: pointer; }
.dk-rmenu button:hover { background: rgba(255, 255, 255, .75); }
.dk-rmenu hr { margin: 4px 10px; border: 0; border-top: 1px solid var(--line); }
.dk-rmenu .dk-dz { color: var(--pen); }
.dk-rpage.dk-empty { background: #F6F6F4; }
.dk-rpage.dk-empty.dk-over { background: #FFFFFF; }
.dk-band.dk-ptab.dk-dash { background: #F6F6F4; box-shadow: none; outline: 1.5px dashed var(--slot); outline-offset: -1.5px; }
.dk-showP { display: none; }
@media (max-width: 640px) { .dk-showP { display: inline; } }
.dk-btn.dk-danger { background: var(--pen); color: #FFFFFF; }
.dk-scratch { margin-top: 6px; font: 500 14.5px var(--ui); color: var(--ink); text-decoration: none; border-bottom: 1px solid var(--slot); }
@media (max-width: 640px) { .dk-rmenu { left: 16px; right: 16px; width: auto; margin-left: 0; } }
/* ================= ACCOUNT: the whole account is one receipt ================= */
.dk-menu .dk-who { padding: 8px 12px 10px; margin-bottom: 4px; border-bottom: 1px solid var(--line); font-size: 12.5px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; }
.dk-menu .dk-who b { display: block; font: 600 14.5px var(--ui); color: var(--ink); }
.dk-menu:has(.dk-who) { width: 250px; }
.dk-menu a:has(span) { display: flex; justify-content: space-between; gap: 14px; }
.dk-menu a span { font: 500 13px var(--mono); color: var(--ink-3); }
.dk-acc { max-width: 1000px; margin: 0 auto; padding: 40px 24px 150px; display: grid; grid-template-columns: 300px 500px; justify-content: center; gap: 90px; align-items: start; }
.dk-acc > * { min-width: 0; }
.dk-aside { position: sticky; top: 28px; padding-top: 28px; }
.dk-aside h1 { margin: 0 0 10px; font: 600 30px/1.15 var(--ui); letter-spacing: -.025em; color: var(--ink); text-wrap: balance; }
.dk-alede { margin: 0 0 16px; font: 400 15px/1.5 var(--ui); color: var(--ink-3); text-wrap: pretty; }
.dk-rcpt { position: relative; padding: 36px 36px 46px; background: #FFFFFF; font: 400 14px/1.7 var(--mono); color: #222; transform: rotate(-.6deg); transform-origin: 50% 0;
  box-shadow: 0 1px 0 rgba(0, 0, 0, .04), 0 18px 30px -20px rgba(0, 0, 0, .4), 0 0 0 1px rgba(0, 0, 0, .04);
  -webkit-mask: linear-gradient(#000, #000) top / 100% calc(100% - 10px) no-repeat, conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / 16px 10px repeat-x;
  mask: linear-gradient(#000, #000) top / 100% calc(100% - 10px) no-repeat, conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / 16px 10px repeat-x; }
.dk-rcpt.dk-print { animation: dk-printr 1.1s steps(18) both; }
@keyframes dk-printr { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
.dk-rhd { margin-bottom: 18px; text-align: center; }
.dk-rhd b { display: block; font: 700 17px var(--ui); letter-spacing: -.02em; color: #111; }
.dk-rhd b i { display: inline-block; width: 6px; height: 6px; margin-left: 2px; border-radius: 50%; background: var(--hl); }
.dk-rhd span { font-size: 12.5px; color: #777; }
.dk-rr { display: flex; gap: 8px; align-items: baseline; }
.dk-rr > span:first-child { flex: none; width: 52px; color: #888; }
.dk-rr .dk-rd2 { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; }
.dk-rr .dk-rd2::after { content: " ................................................................................"; color: #BBB; }
.dk-rr > b { flex: none; font-weight: 600; color: #111; }
.dk-rr.dk-free > b { font-weight: 400; color: #888; }
.dk-rr.dk-new { background: linear-gradient(transparent 52%, var(--hl) 52%, var(--hl) 94%, transparent 94%); }
.dk-rcpt hr { margin: 14px 0; border: 0; border-top: 1.5px dashed #CCC; }
.dk-cust .dk-rr > span:first-child { width: 86px; }
.dk-cust .dk-v { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #111; }
.dk-ed { flex: none; padding: 0; border: 0; background: none; font: 500 12.5px var(--mono); color: #111; text-decoration: underline; text-decoration-color: #BBB; text-underline-offset: 3px; cursor: pointer; }
.dk-ed:hover { text-decoration-color: #111; }
.dk-ed.dk-mute { color: #888; }
.dk-ed:disabled { opacity: .5; cursor: default; }
.dk-blank { display: block; flex: 1; min-width: 0; width: 100%; margin: 2px 0 10px; padding: 6px 0 4px; border: 0; border-bottom: 1.5px solid #111; border-radius: 0; background: transparent; font: 400 14px var(--mono); color: #111; outline: none; }
.dk-blank::placeholder { color: #AAA; }
.dk-blank:focus { background: rgba(255, 225, 77, .25); }
.dk-pwbox { padding: 6px 0 2px 94px; }
.dk-ract { display: flex; gap: 14px; justify-content: flex-end; margin-bottom: 6px; }
.dk-rlab { margin: 2px 0 6px; font-size: 12px; letter-spacing: .08em; color: #888; }
.dk-tot { display: flex; justify-content: space-between; align-items: baseline; margin-top: 4px; font: 700 22px var(--mono); color: #111; }
.dk-tot .dk-n { font: 700 64px/1 var(--mono); letter-spacing: -.04em; }
.dk-tot small { font: 400 13px var(--mono); color: #666; }
.dk-fine { margin-top: 14px; font-size: 12.5px; line-height: 1.55; color: #555; }
.dk-fine a { color: #111; }
.dk-rdata { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
.dk-mutec { color: #888; }
.dk-rpro { margin: 4px 0 10px; padding: 10px 12px; border: 1.5px solid #111; text-align: center; }
.dk-rpro b { display: block; font: 700 15px var(--mono); }
.dk-meter { height: 6px; margin: 8px 0 4px; overflow: hidden; border-radius: 3px; background: #EEE; }
.dk-meter i { display: block; height: 100%; border-radius: 3px; background: #111; }
.dk-stub { position: relative; margin: 26px -36px -46px; padding: 20px 36px 34px; border-top: 2px dashed #CFCFCF; text-align: center; transform-origin: 0 0; transition: transform .5s cubic-bezier(.2, .8, .2, 1); }
.dk-stub::before { content: "✂"; position: absolute; left: 16px; top: -13px; padding: 0 4px; background: #FFFFFF; font-size: 15px; color: #AAA; }
.dk-stub button { border: 0; background: none; font: 500 13px var(--mono); color: var(--pen); text-decoration: underline; text-decoration-color: rgba(224, 53, 43, .35); text-underline-offset: 3px; cursor: pointer; }
.dk-stub small { display: block; margin-top: 4px; font-size: 11.5px; color: #999; }
.dk-stub.dk-tear { transform: rotate(4deg) translate(6px, 10px); }
.dk-pill.dk-pay { width: min(700px, calc(100% - 28px)); padding: 10px; border-radius: 26px; }
.dk-pane.dk-plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; width: 100%; }
.dk-plan { display: grid; gap: 2px; padding: 14px 16px; border: 0; border-radius: 18px; background: rgba(255, 255, 255, .7); box-shadow: inset 0 0 0 .5px rgba(13, 14, 16, .12); text-align: left; font-family: var(--ui); cursor: pointer; transition: transform .15s; }
.dk-plan:active { transform: scale(.98); }
.dk-plan:disabled { cursor: default; opacity: .6; }
.dk-plan b { font: 600 15.5px var(--ui); color: var(--ink); }
.dk-plan small { font-size: 13px; line-height: 1.35; color: var(--ink-3); }
.dk-plan .dk-p { margin-top: 8px; font: 600 15px var(--ui); color: var(--ink); }
.dk-plan.dk-best { background: var(--ink); } .dk-plan.dk-best b, .dk-plan.dk-best .dk-p { color: #FFFFFF; } .dk-plan.dk-best small { color: rgba(255, 255, 255, .6); }
.dk-acc.dk-n { grid-template-columns: minmax(0, 500px); gap: 26px; padding-top: 24px; }
.dk-acc.dk-n .dk-aside { position: static; padding-top: 0; }
@media (max-width: 640px) {
  .dk-acc.dk-n { padding: 12px 16px 150px; }
  .dk-aside h1 { font-size: 25px; }
  .dk-rcpt { padding: 26px 20px 36px; font-size: 13.5px; transform: rotate(-.4deg); }
  .dk-rr > span:first-child { width: 44px; }
  .dk-rr { gap: 6px; font-size: 12.5px; }
  .dk-pane.dk-wrap { flex-wrap: wrap; row-gap: 10px; padding: 4px 0; }
  .dk-pane.dk-wrap .dk-tx { flex: 1 0 100%; }
  .dk-pane.dk-wrap .dk-btn { flex: 1; }
  .dk-cust .dk-rr > span:first-child { width: 74px; }
  .dk-pwbox { padding-left: 0; }
  .dk-tot .dk-n { font-size: 54px; }
  .dk-stub { margin: 22px -20px -36px; padding: 18px 20px 28px; }
  .dk-pane.dk-plans { grid-template-columns: 1fr; }
  .dk-plan { grid-template-columns: 1fr auto; align-items: center; padding: 12px 14px; }
  .dk-plan .dk-p { grid-row: span 2; margin: 0; }
}
/* ================= BUILDER: write on the page ================= */
.dk-bdoc .dk-e { outline: none; border-radius: 2px; cursor: text; transition: background .2s, box-shadow .2s; font: inherit; color: inherit; }
.dk-bdoc .dk-e:hover { background: rgba(13, 14, 16, .03); box-shadow: 0 0 0 3px rgba(13, 14, 16, .03); }
.dk-bdoc .dk-e:focus { background: rgba(255, 225, 77, .18); box-shadow: 0 0 0 3px rgba(255, 225, 77, .18); }
.dk-bdoc .dk-e.dk-eb { display: block; }
.dk-bdoc .dk-e:empty { display: inline-block; min-width: 110px; min-height: 2em; vertical-align: bottom; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 6' preserveAspectRatio='none'%3E%3Cpath d='M1 3.6 C 30 2.4, 60 4.4, 100 3.2 S 170 2.6, 199 3.8' fill='none' stroke='%23A9ADB4' stroke-width='1.3' stroke-linecap='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") 0 100% / 100% 6px no-repeat; }
.dk-bdoc .dk-e.dk-eb:empty { display: block; width: 100%; }
.dk-bdoc .dk-e:empty::before { content: attr(data-ph); display: block; padding: .55em 0 .35em; font: 400 calc(8 * var(--pt)) / 1.25 var(--ui); letter-spacing: .02em; color: #9A9EA6; white-space: nowrap; pointer-events: none; }
.dk-bdoc .dk-e.dk-eb:empty::before { white-space: normal; }
.dk-bdoc .dk-e:empty:focus { background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 6' preserveAspectRatio='none'%3E%3Cpath d='M1 3.6 C 30 2.4, 60 4.4, 100 3.2 S 170 2.6, 199 3.8' fill='none' stroke='%230D0E10' stroke-width='1.3' stroke-linecap='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") 0 100% / 100% 6px no-repeat, rgba(255, 225, 77, .18); }
.dk-bdoc .dk-nm .dk-e:empty { min-width: 55%; min-height: calc(10 * var(--mm)); }
.dk-bdoc .dk-nm .dk-e:empty::before { padding-top: calc(4.5 * var(--mm)); font-size: calc(9 * var(--pt)); }
.dk-bdoc .dk-row b .dk-e, .dk-bdoc .dk-row span .dk-e { flex: none; font-size: inherit; color: inherit; }
.dk-bdoc .dk-row b { flex: 1; min-width: 0; }
.dk-bdoc .dk-row b .dk-e:empty { min-width: 45%; }
.dk-bdoc .dk-row > span { text-align: right; }
.dk-bdoc .dk-row .dk-edate:empty { min-width: calc(34 * var(--mm)); }
.dk-bdoc .dk-row .dk-edate:empty::before { text-align: right; }
.dk-bdoc .dk-sep { font-style: normal; }
.dk-bdoc .dk-sub .dk-e + .dk-sep::before { content: " • "; color: #999999; font-weight: 400; }
.dk-bdoc .dk-sub .dk-e:empty + .dk-sep::before, .dk-bdoc .dk-sub .dk-sep:has(+ .dk-e:empty)::before { content: "  "; }
.dk-bdoc .dk-ct .dk-sep::before { content: "  •  "; color: #999999; }
.dk-bdoc .dk-ct .dk-e:empty + .dk-sep::before, .dk-bdoc .dk-ct .dk-sep:has(+ .dk-e:empty)::before { content: "   "; }
.dk-bdoc .dk-ct .dk-e:empty { min-width: calc(24 * var(--mm)); }
.dk-bdoc .dk-ct { white-space: normal; }
.dk-bdoc ul { margin: 0; }
.dk-bdoc li .dk-e:empty { min-width: 70%; }
.dk-bdoc .dk-bad { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.3px; text-underline-offset: 4px; text-decoration-skip-ink: none; }
.dk-bdoc .dk-ent { position: relative; margin-bottom: calc(3 * var(--mm)); }
.dk-bdoc .dk-entx { position: absolute; top: 0; right: calc(100% + 8px); opacity: 0; transition: opacity .2s; }
.dk-bdoc .dk-ent:hover .dk-entx, .dk-bdoc .dk-ent:focus-within .dk-entx { opacity: 1; }
.dk-bdoc .dk-entx .dk-add2 { margin: 0; color: var(--pen); } .dk-bdoc .dk-entx .dk-add2::before { content: "×"; }
.dk-add2 { display: inline-flex; align-items: center; gap: 6px; margin-top: calc(1.5 * var(--mm)); padding: 4px 0; border: 0; background: none; font: 500 calc(8.5 * var(--pt)) var(--ui); color: var(--pencil); cursor: pointer; white-space: nowrap; }
.dk-add2:hover, .dk-add2:focus-visible { color: var(--ink); }
.dk-add2::before { content: "+"; font-size: 1.25em; line-height: 1; }
.dk-add2.dk-nox::before { content: ""; }
.dk-bdoc li.dk-addli { list-style: none; }
.dk-bdoc li.dk-addli .dk-add2 { margin: 0; }
.dk-addsec { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: calc(6 * var(--mm)); padding-top: calc(3 * var(--mm)); border-top: 1px dashed #E2E3E6; }
.dk-addsec .dk-add2 { margin: 0; white-space: normal; text-align: left; }
.dk-bpage.dk-compact .dk-bdoc { line-height: calc(4.4 * var(--mm)); }
.dk-bpage.dk-compact .dk-dh { padding-top: calc(3.2 * var(--mm)); }
.dk-bpage.dk-compact .dk-ent { margin-bottom: calc(1.6 * var(--mm)); }
.dk-fn.dk-soft b { color: var(--ink-2); font-weight: 500; }
.dk-fn.dk-crossed { opacity: .5; } .dk-fn.dk-crossed b { text-decoration: line-through; text-decoration-color: var(--pen); text-decoration-thickness: 2px; }
.dk-threads.dk-redt .dk-soft path { stroke: var(--pencil); } .dk-threads.dk-redt .dk-soft circle { fill: var(--pencil); }
.dk-gbtn .dk-grade { animation: dk-regrade .7s cubic-bezier(.5, 0, .3, 1) both; }
@keyframes dk-regrade { from { opacity: .35; transform: scale(.94); } to { opacity: 1; transform: none; } }
.dk-looks { position: absolute; z-index: 3; top: 8px; left: calc(100% + 40px); display: grid; gap: 18px; }
.dk-looks button, .dk-looksrow button { display: grid; justify-items: center; gap: 7px; padding: 0; border: 0; background: none; font: 500 12px var(--ui); color: var(--ink-3); cursor: pointer; }
.dk-looks button[aria-pressed="true"], .dk-looksrow button[aria-pressed="true"] { color: var(--ink); font-weight: 600; }
.dk-lpg { width: 54px; height: 70px; padding: 8px 7px; display: grid; align-content: start; gap: 3px; background: #FFFFFF; box-shadow: 0 1px 2px rgba(0, 0, 0, .1), 0 6px 14px -8px rgba(0, 0, 0, .25); transition: transform .25s cubic-bezier(.2, .8, .2, 1), box-shadow .25s; }
button:hover > .dk-lpg { transform: translateY(-2px); }
button[aria-pressed="true"] > .dk-lpg { transform: translateY(-3px); box-shadow: 0 0 0 1.5px var(--ink), 0 10px 18px -8px rgba(0, 0, 0, .35); }
.dk-lpg i { display: block; height: 3px; border-radius: 1px; background: #D5D7DB; }
.dk-lpg i.dk-lh { width: 60%; height: 5px; margin-bottom: 2px; background: #222222; }
.dk-lpg i.dk-ls { width: 40%; height: 2px; margin-top: 3px; background: #222222; }
.dk-l-modern i.dk-lh, .dk-l-modern i.dk-ls { background: #1F4FD8; }
.dk-l-compact { gap: 2px; } .dk-l-compact i { height: 2px; }
.dk-looksrow { display: flex; justify-content: center; gap: 22px; margin: 0 0 18px; }
.dk-looksrow .dk-lpg { width: 40px; height: 52px; padding: 6px 5px; }
@media (hover: none) { .dk-bdoc .dk-entx { opacity: 1; } }
/* the free builder's bar: the mark, what this is, and the way in */
.dk-pubt { font: 500 13px var(--ui); color: var(--ink-2); }
@media (max-width: 640px) {
  &.dk-pub .dk-bar { grid-template-columns: auto 1fr auto; grid-template-areas: none; height: 56px; padding: 0 18px; column-gap: 12px; }
  &.dk-pub .dk-mark, &.dk-pub .dk-me { grid-area: auto; }
  &.dk-pub .dk-pubt { font-size: 12px; color: var(--ink-3); }
  &.dk-pub .dk-me .dk-cr { display: inline; }
}
/* ---- log in, sign up, passwords: one pill in the middle of the desk ---- */
&.dk-auth .dk-desk { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px 20px 150px; overflow-x: hidden; }
.dk-au { position: relative; z-index: 2; width: min(540px, 100%); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; }
.dk-auhd { transition: opacity .4s, transform .6s cubic-bezier(.6, 0, .2, 1); }
.dk-auk { margin: 0 0 18px; font: 600 11.5px var(--mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ink-3); }
.dk-auhd h1 { margin: 0; font: 700 56px/1.04 var(--ui); letter-spacing: -.04em; text-wrap: balance; }
.dk-auhd h1 em { font-style: normal; background: linear-gradient(transparent 58%, var(--hl) 58%, var(--hl) 92%, transparent 92%) 0 0 / 0% 100% no-repeat; animation: dk-hlsweep .9s .35s cubic-bezier(.6, 0, .2, 1) forwards; }
@keyframes dk-hlsweep { to { background-size: 100% 100%; } }
.dk-auhd p { margin: 14px auto 0; max-width: 440px; font-size: 16px; line-height: 1.5; color: var(--ink-3); text-wrap: pretty; }
.dk-auhd p b { color: var(--ink); font-weight: 600; }
.dk-pill.dk-aupill { position: relative; left: auto; bottom: auto; width: 100%; margin-top: 36px; transform: translateY(0); padding: 6px 6px 6px 22px; transition: transform .7s cubic-bezier(.6, 0, .2, 1); }
.dk-aupill .dk-pane { gap: 8px; }
.dk-aupill input { flex: 1; min-width: 0; height: 46px; border: 0; padding: 0; background: none; outline: none; font: 500 16px var(--ui); color: var(--ink); text-align: left; }
.dk-aupill input::placeholder { color: var(--pencil); }
.dk-aupill .dk-tx { text-align: left; }
.dk-auchip { flex: none; max-width: 46%; overflow: hidden; text-overflow: ellipsis; display: inline-block; height: 34px; line-height: 34px; padding: 0 12px; margin-left: -12px; border: 0; border-radius: 999px; background: rgba(13, 14, 16, .06); font: 500 13.5px var(--ui); color: var(--ink-2); white-space: nowrap; cursor: pointer; }
.dk-auchip:hover { background: rgba(13, 14, 16, .1); }
.dk-aushow { flex: none; border: 0; background: none; padding: 0 6px; font: 500 13.5px var(--ui); color: var(--ink-3); cursor: pointer; }
.dk-auerr { min-height: 20px; margin-top: 14px; font-size: 14px; line-height: 1.45; color: var(--pen); text-wrap: pretty; }
.dk-auerr a { color: var(--ink); font-weight: 600; }
.dk-aufoot { margin-top: 10px; display: grid; justify-items: center; gap: 16px; font-size: 14.5px; color: var(--ink-3); transition: opacity .4s; }
.dk-aufoot a, .dk-aufoot .dk-aulink { color: var(--ink); font-weight: 600; text-decoration: underline; text-decoration-color: var(--slot); text-underline-offset: 4px; }
.dk-aulink { border: 0; background: none; padding: 0; font: inherit; cursor: pointer; }
.dk-auor { font-size: 13px; color: var(--pencil); }
.dk-aug { display: inline-flex; align-items: center; gap: 10px; height: 46px; padding: 0 22px; border: 0; border-radius: 999px; font: 600 15px var(--ui); color: var(--ink); background: var(--glass); -webkit-backdrop-filter: blur(28px) saturate(1.8); backdrop-filter: blur(28px) saturate(1.8); box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh); cursor: pointer; }
.dk-aug:disabled { opacity: .5; cursor: default; }
.dk-auleg { font-size: 12.5px; color: var(--pencil); }
.dk-aufoot .dk-auleg a { color: inherit; font-weight: 400; text-decoration: none; margin: 0 6px; }
.dk-aufoot small { font-size: 13px; color: var(--pencil); max-width: 380px; line-height: 1.45; }
.dk-aufoot small a { font-weight: 500; }
.dk-austep { display: grid; justify-items: center; gap: 8px; }
/* the edges of your papers, at the bottom of the screen */
.dk-aupeek { position: fixed; z-index: 1; left: 50%; bottom: 0; width: 560px; height: 120px; transform: translateX(-50%); pointer-events: none; transition: transform .9s cubic-bezier(.6, 0, .2, 1), opacity .6s; }
.dk-aupeek i { position: absolute; left: 50%; bottom: -330px; width: 420px; height: 440px; margin-left: -210px; background: #FFFFFF; box-shadow: 0 -1px 0 rgba(0, 0, 0, .04), 0 -10px 30px -18px rgba(0, 0, 0, .35); }
.dk-aupeek i:nth-child(1) { transform: translate(-150px, 30px) rotate(-5deg); }
.dk-aupeek i:nth-child(2) { transform: translate(150px, 34px) rotate(4deg); background: var(--ink); height: 60px; bottom: -14px; width: 300px; margin-left: -150px; border-radius: 10px 10px 0 0; }
.dk-aupeek i:nth-child(2)::before { content: ""; position: absolute; left: 18px; top: 16px; width: 110px; height: 6px; border-radius: 3px; background: rgba(255, 255, 255, .5); }
.dk-aupeek i:nth-child(3) { transform: rotate(-.6deg); }
.dk-aupeek i:nth-child(3)::after { content: ""; position: absolute; left: 34px; right: 34px; top: 30px; height: 70px; background: linear-gradient(#DDD, #DDD) 0 0 / 45% 9px no-repeat, linear-gradient(#EEE, #EEE) 0 22px / 70% 5px no-repeat, linear-gradient(#111, #111) 0 40px / 100% 1.5px no-repeat, linear-gradient(#EEE, #EEE) 0 58px / 85% 5px no-repeat; }
/* in: the words go, the pill drops to its place, the papers rise */
&.dk-in .dk-auhd { opacity: 0; transform: translateY(-30px); }
&.dk-in .dk-aufoot, &.dk-in .dk-auerr, &.dk-in .dk-bar .dk-me { opacity: 0; pointer-events: none; transition: opacity .3s; }
&.dk-in .dk-aupill { transform: translateY(var(--drop, 0px)); }
&.dk-in .dk-aupeek { transform: translate(-50%, -260px); opacity: 0; }
@media (max-height: 760px) { .dk-aupeek { display: none; } &.dk-auth .dk-desk { padding-bottom: 60px; } }
@media (max-width: 640px) {
  &.dk-auth .dk-bar { grid-template-columns: 1fr auto; grid-template-areas: none; height: 56px; padding: 0 18px; }
  &.dk-auth .dk-bar > span:empty { display: none; }
  &.dk-auth .dk-mark, &.dk-auth .dk-me { grid-area: auto; }
  &.dk-auth .dk-me .dk-cr { display: inline; }
  &.dk-auth .dk-desk { justify-content: flex-start; padding: 12vh 16px 140px; }
  .dk-auhd h1 { font-size: 40px; }
  .dk-auhd p { font-size: 15px; }
  .dk-pill.dk-aupill { margin-top: 28px; padding-left: 18px; }
  .dk-auchip { max-width: 92px; padding: 0 10px; margin-left: -10px; font-size: 12.5px; }
  .dk-aushow { display: none; }
  .dk-aupill .dk-btn { padding: 0 18px; }
  .dk-aupeek { width: 402px; }
  .dk-aupeek i { width: 300px; margin-left: -150px; bottom: -360px; }
  .dk-aupeek i:nth-child(2) { width: 200px; margin-left: -100px; transform: translate(110px, 34px) rotate(4deg); }
  .dk-aupeek i:nth-child(1) { transform: translate(-110px, 30px) rotate(-5deg); }
}
/* ---- 404 and the error page ---- */
.dk-lostw { max-width: 1040px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 520px; gap: 64px; align-items: start; padding-top: 30px; }
.dk-lostt h1 { margin: 0; font: 700 40px/1.08 var(--ui); letter-spacing: -.03em; }
.dk-lostt p { margin: 14px 0 0; max-width: 380px; font-size: 16px; line-height: 1.55; color: var(--ink-3); text-wrap: pretty; }
.dk-lostt p b { color: var(--ink); font-weight: 600; }
.dk-lostt .dk-digest { font: 500 12px var(--mono); color: var(--pencil); }
.dk-lostp { position: relative; display: block; background: #FFFFFF; box-shadow: var(--sheet-sh); }
.dk-nf { padding: 70px 56px 80px; min-height: 520px; transform: rotate(1.2deg); animation: dk-land .6s cubic-bezier(.2, .8, .2, 1); }
.dk-lab4 { display: block; margin-bottom: 10px; font: 500 12px var(--ui); letter-spacing: .06em; text-transform: uppercase; color: var(--pencil); }
.dk-lab4b { margin-top: 64px; }
.dk-addr { font: 500 25px/1.3 var(--mono); letter-spacing: -.02em; color: #111; overflow-wrap: anywhere; }
.dk-bad4 { position: relative; margin-left: .3em; color: var(--pen); }
.dk-bad4::after { content: ""; position: absolute; left: -10px; right: -10px; top: -8px; bottom: -8px; border: 2px solid var(--pen); border-radius: 50% 45% 52% 48%; transform: rotate(-3deg); clip-path: inset(0 100% 0 0); animation: dk-circle4 .7s .35s cubic-bezier(.6, 0, .2, 1) forwards; }
@keyframes dk-circle4 { to { clip-path: inset(0 0 0 0); } }
.dk-pn4 { margin: 34px 0 0 40%; max-width: 260px; font: 400 18px/1.4 var(--ui); color: var(--pen); }
.dk-pn4 b { display: block; font-weight: 600; }
.dk-sug { display: block; font: 500 17px/1.9 var(--mono); color: #111; text-decoration: none; }
.dk-sug u { text-decoration: none; background: linear-gradient(transparent 55%, var(--hl) 55%, var(--hl) 92%, transparent 92%); }
.dk-sug:hover u { background: var(--hl); }
.dk-ln2 { display: block; height: 9px; margin: 9px 0; border-radius: 3px; background: rgba(13, 14, 16, .08); }
.dk-ln2.dk-rule { height: 1.5px; margin: 16px 0 0; border-radius: 0; background: #111; }
.dk-torn { padding: 56px 50px 40px; min-height: 330px; transform: rotate(-2.2deg); -webkit-mask: linear-gradient(#000, #000) top / 100% calc(100% - 14px) no-repeat, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 14'%3E%3Cpath d='M0 0h40v4l-5 8-6-6-5 7-6-8-5 6-6-7-4 5-3-5z'/%3E%3C/svg%3E") bottom / 40px 14px repeat-x; mask: linear-gradient(#000, #000) top / 100% calc(100% - 14px) no-repeat, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 14'%3E%3Cpath d='M0 0h40v4l-5 8-6-6-5 7-6-8-5 6-6-7-4 5-3-5z'/%3E%3C/svg%3E") bottom / 40px 14px repeat-x; }
.dk-scrap { width: 46%; height: 120px; margin: 26px 0 0 48%; padding: 30px 26px 0; background: #FFFFFF; box-shadow: var(--sheet-sh); transform: rotate(5deg); animation: dk-fall .9s .2s cubic-bezier(.3, 1.3, .5, 1) both; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 14'%3E%3Cpath d='M0 14V8l5-6 6 6 5-7 6 8 5-6 6 7 4-5 3 5v10z'/%3E%3C/svg%3E") top / 40px 14px repeat-x, linear-gradient(#000, #000) bottom / 100% calc(100% - 13px) no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 14'%3E%3Cpath d='M0 14V8l5-6 6 6 5-7 6 8 5-6 6 7 4-5 3 5v10z'/%3E%3C/svg%3E") top / 40px 14px repeat-x, linear-gradient(#000, #000) bottom / 100% calc(100% - 13px) no-repeat; }
@keyframes dk-fall { from { transform: translate(-30px, -60px) rotate(-1deg); } }
@media (max-width: 1099px) {
  .dk-lostw { grid-template-columns: minmax(0, 1fr); gap: 34px; padding-top: 10px; max-width: 600px; }
}
@media (max-width: 640px) {
  .dk-lostt h1 { font-size: 31px; }
  .dk-nf { padding: 40px 28px 44px; min-height: 0; }
  .dk-addr { font-size: 19px; }
  .dk-pn4 { margin: 26px 0 0; }
  .dk-lab4b { margin-top: 34px; }
  .dk-torn { padding: 34px 24px 30px; min-height: 240px; }
  &.dk-lost .dk-bar { grid-template-columns: 1fr auto; grid-template-areas: none; height: 56px; padding: 0 18px; }
  &.dk-lost .dk-bar > span:empty { display: none; }
  &.dk-lost .dk-mark, &.dk-lost .dk-me { grid-area: auto; }
  &.dk-lost .dk-me .dk-cr { display: inline; }
}
@media (prefers-reduced-motion: reduce) {
  & *, & *::before, & *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;
