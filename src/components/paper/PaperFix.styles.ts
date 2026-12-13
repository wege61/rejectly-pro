import styled, { createGlobalStyle } from "styled-components";

/* Class names used inside <Root>; the styles below scope them to it. */
const names = ["after", "back", "bar", "beam", "blank", "btn", "close", "credits", "desk", "draw", "err", "fine", "fname", "ghost", "grade", "gradePass", "gradeWait", "heading", "hideNarrow", "lines", "link", "list", "listPencil", "ln", "margin", "mk", "name", "narrow", "note", "noteAsk", "noteDim", "noteGone", "ok", "pane", "paper", "pay", "payHead", "pencil", "pill", "pillOpen", "pin", "pins", "plan", "plans", "prog", "row", "sheet", "track", "tx", "w", "working", "contact", "divider", "dh", "para", "summary", "sub", "bold", "details", "cert"] as const;
export const s = Object.fromEntries(names.map((n) => [n, `pf-${n}`])) as Record<(typeof names)[number], string>;

/* The resume is the interface. One sheet of paper on a desk, marked up in red pen;
   one glass pill holds every action. Colours: pen = what the ATS rejects,
   highlighter = what the user added, pass = the final grade only, pencil = optional. */
/* The same Roboto files the PDF embeds, so the page and the download share their glyphs. */
export const PaperFonts = createGlobalStyle`
  @font-face { font-family: "RjResume"; src: url("/fonts/Roboto-Regular.ttf") format("truetype"); font-weight: 400; font-display: swap; }
  @font-face { font-family: "RjResume"; src: url("/fonts/Roboto-Bold.ttf") format("truetype"); font-weight: 700; font-display: swap; }
`;

export const Root = styled.div`
& {
  --desk: var(--rj-paper, #F3F4F1);
  --ink: var(--rj-ink, #0D0E10);
  --ink-2: var(--rj-ink-2, #4A4D55);
  --ink-3: var(--rj-ink-3, #767A83);
  --line: var(--rj-line, rgba(13, 14, 16, .1));
  --pen: var(--rj-pen, #E0352B);
  --hl: var(--rj-hl, #CFE1FF);
  --hl-ink: var(--rj-hl-dot, #2F7BFF);
  --pass: var(--rj-pass, #138A52);
  --btn: var(--rj-btn, #0D0E10);
  --btn-ink: var(--rj-btn-ink, #FFFFFF);
  --glass: color-mix(in srgb, var(--rj-surface, #fff) 74%, transparent);
  --glass-edge: color-mix(in srgb, var(--ink) 9%, transparent);
  --glass-sh: 0 24px 60px -24px rgba(0, 0, 0, .35), 0 2px 8px -2px rgba(0, 0, 0, .12);
  --paper-sh: 0 1px 0 rgba(0, 0, 0, .04), 0 30px 60px -30px rgba(0, 0, 0, .28), 0 0 0 1px rgba(0, 0, 0, .05);
  /* A4 at 96 dpi, the size Chrome shows a PDF at 100%. --mm and --pt are the PDF's units. */
  --mm: 3.7795px;
  --pt: 1.3333px;
  --sheet: calc(210 * var(--mm));
  --theme: #111111;

  position: fixed;
  inset: 0;
  z-index: 1045;
  display: flex;
  flex-direction: column;
  background: var(--desk);
  color: var(--ink);
  font-family: var(--rj-font, -apple-system, BlinkMacSystemFont, sans-serif);
  -webkit-font-smoothing: antialiased;
}
[data-theme="dark"] & {
  --glass-sh: 0 24px 60px -24px rgba(0, 0, 0, .8), 0 2px 8px -2px rgba(0, 0, 0, .4);
  --paper-sh: 0 30px 70px -30px rgba(0, 0, 0, .9), 0 0 0 1px rgba(255, 255, 255, .04);
}
& *, & *::before, & *::after { box-sizing: border-box; }
& button, & input { font-family: inherit; }
& :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

/* ---------- top bar: back, the file, credits ---------- */
.pf-bar {
  flex: none;
  height: 56px;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 0 20px;
  padding-top: env(safe-area-inset-top, 0px);
}
.pf-back {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  padding: 6px 8px 6px 2px;
  background: none;
  font: 500 15px var(--rj-font);
  color: var(--ink-2);
  cursor: pointer;
}
.pf-back svg { width: 18px; height: 18px; }
.pf-fname {
  min-width: 0;
  font: 600 14px var(--rj-font);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pf-fname small { font-weight: 400; color: var(--ink-3); font-size: inherit; }
.pf-credits { justify-self: end; font: 500 13px var(--rj-font); color: var(--ink-3); white-space: nowrap; }
.pf-credits b { font: 600 13px var(--rj-font); color: var(--ink); }

/* ---------- the desk scrolls; the page sits on it ---------- */
.pf-desk {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 18px 20px 160px;
  scrollbar-width: none;
}
.pf-desk::-webkit-scrollbar { display: none; }
.pf-sheet { position: relative; width: 100%; max-width: var(--sheet); margin: 0 auto; }
/* With notes in the margin, the page and its margin are centred together. */
&:not(.pf-narrow) .pf-sheet { margin-left: max(0px, calc((100% - var(--sheet) - 360px) / 2)); }

.pf-paper {
  position: relative;
  min-height: calc(297 * var(--mm));
  padding: calc(16 * var(--mm)) calc(18 * var(--mm));
  background: #FFFFFF;
  color: #333333;
  border-radius: 2px;
  box-shadow: var(--paper-sh);
  font: 400 calc(9.5 * var(--pt)) / calc(5 * var(--mm)) "RjResume", Roboto, Arial, sans-serif;
  overflow-wrap: anywhere;
}
.pf-lines { transition: opacity .4s; }

/* the original, as the ATS reads it: plain lines in the same type as the PDF */
.pf-ln { position: relative; white-space: pre-wrap; }
.pf-name { margin-top: calc(1.85 * var(--mm)); font-size: calc(22 * var(--pt)); font-weight: 700; line-height: calc(7 * var(--mm)); color: var(--theme); }
.pf-lines .pf-name { margin-bottom: calc(2.5 * var(--mm)); }
.pf-heading { margin-top: calc(3 * var(--mm)); font-size: calc(10.5 * var(--pt)); font-weight: 700; letter-spacing: calc(.35 * var(--mm)); color: var(--theme); }
.pf-mk { box-shadow: inset 0 -1.5px 0 rgba(224, 53, 43, .75); }

/* ---------- the grade, circled in pen ---------- */
.pf-grade {
  position: absolute;
  top: -6px;
  left: calc(100% + 30px);
  width: 92px;
  height: 74px;
  display: grid;
  place-items: center;
  color: var(--pen);
  transition: color .4s;
}
.pf-grade svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.pf-grade path { fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-dasharray: 300; }
.pf-grade b { font: 700 34px/1 var(--rj-font); letter-spacing: -.04em; font-variant-numeric: tabular-nums; transform: rotate(-4deg); }
.pf-draw path { animation: pf-draw .9s .25s cubic-bezier(.6, 0, .3, 1) both; }
@keyframes pf-draw { from { stroke-dashoffset: 300; } }
.pf-gradeWait { color: #B4B6BB; }
.pf-gradePass { color: var(--pass); }
[data-theme="dark"] & .pf-grade { color: #E0352B; }
[data-theme="dark"] & .pf-gradeWait { color: #B4B6BB; }
[data-theme="dark"] & .pf-gradePass { color: #138A52; }

/* ---------- red-pen notes in the right margin ---------- */
.pf-margin { position: absolute; top: 0; left: 100%; width: 0; height: 100%; pointer-events: none; }
.pf-note {
  position: absolute;
  left: 22px;
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding-left: 66px;
  white-space: nowrap;
  font: 500 12.5px/1.2 var(--rj-font);
  color: var(--pen);
  transform: translateY(-50%);
  transition: opacity .35s, transform .35s, color .3s;
  animation: pf-noteIn .45s cubic-bezier(.2, .8, .2, 1) both;
  animation-delay: calc(var(--k, 0) * 70ms + .5s);
}
.pf-note::before {
  content: "";
  position: absolute;
  left: 0;
  top: 50%;
  width: 56px;
  height: 1px;
  background: currentColor;
  opacity: .55;
}
.pf-note em { font: 600 11.5px var(--rj-font); font-style: normal; opacity: .9; }
@keyframes pf-noteIn { from { opacity: 0; transform: translate(-6px, -50%); } }
.pf-noteAsk { color: var(--ink); }
.pf-noteDim { opacity: .28; }
.pf-noteGone { opacity: 0 !important; transform: translate(10px, -50%); }
.pf-pencil { color: var(--ink-3); animation-delay: calc(var(--k, 0) * 90ms + 1.4s); }
.pf-pencil::before { opacity: .35; }

/* pins replace the margin on narrow screens */
.pf-pins { position: absolute; top: 1px; right: -38px; display: flex; gap: 2px; }
.pf-pin {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font: 700 10.5px/1 var(--rj-font);
  color: #fff;
  background: #E0352B;
}

/* ---------- the blanks, written on the page ---------- */
.pf-blank { white-space: normal; }
.pf-blank input {
  min-width: 4ch;
  height: 22px;
  margin: 0 3px;
  padding: 0 5px;
  border: 0;
  border-radius: 2px;
  font: 600 12.5px var(--rj-font);
  color: #1B1C20;
  text-align: center;
  background: linear-gradient(transparent 10%, #CFE1FF 10%, #CFE1FF 92%, transparent 92%);
  box-shadow: inset 0 -2px 0 #1B1C20;
  outline: none;
}
.pf-blank input::placeholder { color: rgba(27, 28, 32, .38); font-weight: 500; }
.pf-blank input:placeholder-shown { background: rgba(47, 123, 255, 0.08); }
.pf-blank input:focus { box-shadow: inset 0 -2px 0 #1B1C20, 0 0 0 3px rgba(47, 123, 255, 0.15); }

/* ---------- the rebuild ---------- */
.pf-working .pf-lines { opacity: .38; }
.pf-beam {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 2px;
  background: #2F7BFF;
  box-shadow: 0 0 16px 3px rgba(47, 123, 255, 0.35);
  pointer-events: none;
  animation: pf-beam 2.8s cubic-bezier(.45, 0, .55, 1) infinite;
}
@keyframes pf-beam { 0% { top: 0; opacity: 0; } 8% { opacity: 1; } 92% { opacity: 1; } 100% { top: 100%; opacity: 0; } }

/* the rewritten page */
.pf-after .pf-w { animation: pf-write .5s cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(var(--i, 0) * 45ms + .1s); }
@keyframes pf-write { from { opacity: 0; transform: translateY(4px); clip-path: inset(0 100% 0 0); } to { opacity: 1; transform: none; clip-path: inset(0 0 0 0); } }
/* Each line box puts its baseline about 3.5 mm below its top, with the height of
   the PDF's advance, so baselines land where renderCVPDF puts them. */
.pf-contact { margin-top: calc(2.57 * var(--mm)); font-size: calc(9 * var(--pt)); color: #555555; white-space: pre-wrap; }
.pf-divider { height: 0; margin: calc(6.58 * var(--mm)) 0 calc(4 * var(--mm)); border-top: calc(.5 * var(--mm)) solid var(--theme); }
.pf-dh {
  padding: calc(4.75 * var(--mm)) 0 calc(1.27 * var(--mm));
  margin-bottom: calc(1.5 * var(--mm));
  border-bottom: calc(.2 * var(--mm)) solid var(--rule);
  font-size: calc(10.5 * var(--pt));
  font-weight: 700;
  letter-spacing: calc(.35 * var(--mm));
  color: var(--theme);
}
.pf-divider + .pf-dh { padding-top: calc(1.23 * var(--mm)); }
.pf-para { white-space: pre-wrap; }
.pf-para.pf-summary { margin-bottom: var(--mm); }
.pf-row { display: flex; justify-content: space-between; align-items: baseline; gap: calc(4 * var(--mm)); padding-bottom: calc(.4 * var(--mm)); line-height: calc(4.4 * var(--mm)); }
.pf-row b { font-size: calc(10.5 * var(--pt)); font-weight: 700; color: #000000; }
.pf-row span { flex: none; font-size: calc(9 * var(--pt)); color: #666666; }
.pf-sub { line-height: calc(4.8 * var(--mm)); color: #444444; }
.pf-sub.pf-bold { font-weight: 700; }
.pf-details { font-size: calc(9 * var(--pt)); line-height: calc(4.4 * var(--mm)); color: #444444; }
.pf-cert .pf-row, .pf-cert .pf-sub { line-height: calc(4 * var(--mm)); padding-bottom: 0; }
.pf-after ul { margin: 0; padding: 0; list-style: none; }
.pf-after li { position: relative; margin: 0 0 calc(.8 * var(--mm)); padding-left: calc(8 * var(--mm)); line-height: calc(4.4 * var(--mm)); }
.pf-after li::before { content: "•"; position: absolute; left: calc(3 * var(--mm)); }
.pf-gap-entry { height: calc(3.5 * var(--mm)); }
.pf-gap-education { height: calc(2.5 * var(--mm)); }
.pf-gap-cert { height: calc(2 * var(--mm)); }
.pf-after mark { background: linear-gradient(transparent 10%, #CFE1FF 10%, #CFE1FF 92%, transparent 92%); color: inherit; padding: 0 2px; }

/* ---------- notes listed under the page (narrow screens) ---------- */
.pf-list { width: 100%; max-width: var(--sheet); margin: 18px auto 0; }
.pf-list > div { display: grid; grid-template-columns: 22px 1fr auto; gap: 10px; align-items: center; padding: 11px 2px; font-size: 15px; line-height: 1.35; }
.pf-list > div + div { border-top: 1px solid var(--line); }
.pf-list i { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 12px var(--rj-font); font-style: normal; color: #fff; background: var(--pen); }
.pf-list em { font: 600 13px var(--rj-font); font-style: normal; color: var(--pen); }
.pf-listPencil i { background: none; color: var(--ink-3); box-shadow: inset 0 0 0 1.5px var(--line); }
.pf-listPencil em { color: var(--ink-3); }
.pf-listPencil span { color: var(--ink-2); }

/* ---------- the pill: every action lives here ---------- */
.pf-pill {
  position: fixed;
  left: 50%;
  bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  z-index: 2;
  width: min(560px, calc(100% - 32px));
  padding: 10px 10px 10px 22px;
  border-radius: 26px;
  transform: translateX(-50%);
  background: var(--glass);
  -webkit-backdrop-filter: blur(28px) saturate(1.8);
  backdrop-filter: blur(28px) saturate(1.8);
  box-shadow: inset 0 0 0 1px var(--glass-edge), var(--glass-sh);
  transition: width .5s cubic-bezier(.32, .72, 0, 1), padding .5s cubic-bezier(.32, .72, 0, 1), border-radius .5s;
}
.pf-pillOpen {
  width: min(520px, calc(100% - 32px));
  padding: 24px;
  border-radius: 30px;
  background: color-mix(in srgb, var(--desk) 95%, transparent);
}
.pf-pane { display: flex; align-items: center; gap: 14px; min-height: 46px; animation: pf-pane .4s cubic-bezier(.2, .8, .2, 1); }
@keyframes pf-pane { from { opacity: 0; transform: translateY(6px); } }
.pf-tx { flex: 1; min-width: 0; font-size: 15px; line-height: 1.35; color: var(--ink-2); }
.pf-tx b { color: var(--ink); font-weight: 600; }
.pf-tx small { display: block; font-size: 13px; color: var(--ink-3); }
.pf-ok { display: block; margin-bottom: 2px; font-size: 12.5px; font-weight: 500; color: var(--pass); }
.pf-err { display: block; margin-bottom: 2px; font-size: 13px; font-weight: 500; color: var(--pen); }
.pf-btn {
  flex: none;
  height: 46px;
  padding: 0 22px;
  border: 0;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font: 600 15.5px var(--rj-font);
  color: var(--btn-ink);
  background: var(--btn);
  cursor: pointer;
  white-space: nowrap;
  transition: transform .2s, opacity .2s;
}
.pf-btn:active { transform: scale(.97); }
.pf-btn:disabled { opacity: .5; cursor: default; }
.pf-btn svg { width: 16px; height: 16px; }
.pf-ghost { color: var(--ink); background: color-mix(in srgb, var(--ink) 7%, transparent); }
.pf-link { border: 0; padding: 0; background: none; font: inherit; color: var(--ink-3); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

/* paying: the pill opens into a chooser */
.pf-payHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.pf-pay h2 { margin: 0; font-size: 21px; font-weight: 700; letter-spacing: -.03em; color: var(--ink); }
.pf-pay p { margin: 4px 0 16px; font-size: 14px; color: var(--ink-2); }
.pf-close { flex: none; width: 30px; height: 30px; margin: -4px -4px 0 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--ink) 7%, transparent); color: var(--ink-2); cursor: pointer; }
.pf-close svg { width: 12px; height: 12px; }
.pf-plans { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 0 0 14px; padding: 0; border: 0; }
.pf-plan { position: relative; display: grid; gap: 2px; padding: 14px 14px 13px; border-radius: 18px; background: color-mix(in srgb, var(--ink) 4%, transparent); box-shadow: inset 0 0 0 1px var(--line); cursor: pointer; transition: box-shadow .2s, background .2s; }
.pf-plan input { position: absolute; opacity: 0; pointer-events: none; }
.pf-plan b { font: 700 24px/1.1 var(--rj-font); letter-spacing: -.035em; color: var(--ink); }
.pf-plan b small { font: 500 13px var(--rj-font); letter-spacing: 0; color: var(--ink-3); }
.pf-plan span { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.pf-plan i { font-style: normal; font-size: 12.5px; color: var(--ink-3); }
.pf-plan:has(input:checked) { background: var(--btn); box-shadow: none; }
.pf-plan:has(input:checked) b, .pf-plan:has(input:checked) span { color: var(--btn-ink); }
.pf-plan:has(input:checked) i, .pf-plan:has(input:checked) b small { color: color-mix(in srgb, var(--btn-ink) 60%, transparent); }
.pf-plan:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.pf-pay .pf-btn { width: 100%; }
.pf-fine { margin: 12px 0 0 !important; font-size: 12.5px !important; text-align: center; color: var(--ink-3) !important; }

/* working: a thin line that fills */
.pf-prog { flex: 1; display: grid; gap: 9px; padding: 4px 12px 4px 0; }
.pf-prog b { font-size: 15px; font-weight: 600; color: var(--ink); }
.pf-track { height: 3px; border-radius: 2px; background: var(--line); overflow: hidden; }
.pf-track i { display: block; height: 100%; border-radius: inherit; background: var(--ink); transition: width .6s cubic-bezier(.4, 0, .2, 1); }

/* ---------- narrow: no margin, the page fills the width ---------- */
/* Smaller type on narrow screens, same proportions as the PDF (1 pt = 0.3528 mm). */
&.pf-narrow { --mm: 3.175px; --pt: 1.12px; }
&.pf-narrow .pf-desk { padding: 10px 14px 190px; }
&.pf-narrow .pf-bar { padding: 0 14px; height: 52px; }
&.pf-narrow .pf-paper { min-height: 0; padding: 24px 46px 30px 22px; }
&.pf-narrow .pf-name, &.pf-narrow .pf-contact { padding-right: 58px; }
&.pf-narrow .pf-grade { top: 12px; left: auto; right: 12px; width: 72px; height: 58px; }
&.pf-narrow .pf-grade b { font-size: 26px; }
&.pf-narrow .pf-pill { padding: 10px 10px 10px 18px; }
&.pf-narrow .pf-pillOpen { padding: 22px 18px 18px; }
&.pf-narrow .pf-tx { font-size: 14px; }
&.pf-narrow .pf-hideNarrow { display: none; }

@media (prefers-reduced-motion: reduce) {
  & *, & *::before { animation-duration: .01s !important; animation-delay: 0s !important; transition-duration: .01s !important; }
  .pf-beam { display: none; }
}
`;
