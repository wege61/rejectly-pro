import styled from "styled-components";

/*
 * The ATS checker inside the public shell (tokens from Public.styles).
 * Desktop ≥ 1000px: the sheet is 600px wide; on the result the margin to its left
 * holds the red-pen notes, tied to their lines by threads.
 * Tablet and phone: one column; each note sits under its own line.
 */
export const Root = styled.div`
  padding: calc(104px + env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) 150px max(20px, env(safe-area-inset-left, 0px));

  /* ---------- the hero: Maya under the glass ---------- */
  .ac-hero { max-width: 1180px; margin: 0 auto; text-align: center; }
  .ac-hero h1 { margin: 0; font: 700 72px/1.02 var(--ui); letter-spacing: -0.045em; color: var(--ink); }
  .lede { margin: 14px auto 0; max-width: 560px; font-size: 18px; line-height: 1.5; color: var(--ink-3); text-wrap: pretty; }
  .ac-alt { margin: 30px 0 0; font-size: 15px; color: var(--ink-3); }
  .ac-alt button { padding: 0; border: 0; background: none; font: inherit; color: var(--ink); text-decoration: underline; text-decoration-color: rgba(13, 14, 16, 0.3); text-underline-offset: 3px; cursor: pointer; }
  .ac-alt button:hover { text-decoration-color: var(--ink); }

  .ac-stage { position: relative; width: 600px; margin: 48px auto 0; text-align: left; }

  /* ---------- the sheet ---------- */
  .ac-sheet { --h: 170px; position: relative; height: 780px; user-select: none; -webkit-user-select: none; }
  .ac-sheet.maya { cursor: ns-resize; touch-action: pan-y; }
  .ac-sheet.own { height: auto; min-height: 780px; }
  .lay { position: absolute; inset: 0; overflow: hidden; background: #fff; }
  .lay.text { box-shadow: var(--sheet-sh); }
  .own .lay.text { position: relative; inset: auto; min-height: 780px; }
  .own.scanning .lay.text {
    -webkit-mask: linear-gradient(to bottom, #000 var(--y), rgba(0, 0, 0, 0.12) var(--y));
    mask: linear-gradient(to bottom, #000 var(--y), rgba(0, 0, 0, 0.12) var(--y));
  }
  .maya .lay.file {
    -webkit-mask: linear-gradient(to bottom, #000 calc(var(--y) - var(--h) / 2), transparent calc(var(--y) - var(--h) / 2), transparent calc(var(--y) + var(--h) / 2), #000 calc(var(--y) + var(--h) / 2));
    mask: linear-gradient(to bottom, #000 calc(var(--y) - var(--h) / 2), transparent calc(var(--y) - var(--h) / 2), transparent calc(var(--y) + var(--h) / 2), #000 calc(var(--y) + var(--h) / 2));
  }
  .ac-wait { position: absolute; left: 44px; right: 44px; top: 50px; display: grid; gap: 14px; }
  .ac-wait i { display: block; height: 8px; border-radius: 4px; background: #ECEDEA; }

  /* what the ATS read: plain text, in the order it came out */
  .atx { padding: 46px 44px; font: 400 13px/1.75 var(--print); color: #222; white-space: pre-wrap; overflow-wrap: anywhere; }
  .atx .l, .atx .l-wrap { display: block; min-height: 1.75em; }
  .atx .bad { background: rgba(224, 53, 43, 0.08); box-shadow: inset 0 -2px 0 rgba(224, 53, 43, 0.5); }
  .atx .gap { display: block; height: 70px; margin: 4px 0; border: 1.5px dashed rgba(224, 53, 43, 0.55); border-radius: 3px; }
  .atx .dim { color: #aaa; }
  .atx .they { display: none; }

  /* her Canva file, drawn */
  .cv2 { position: absolute; inset: 0; display: grid; grid-template-columns: 210px 1fr; font-family: var(--doc); }
  .cv2 .sd { padding: 44px 24px; font-size: 12px; line-height: 1.6; color: #eee; background: #3b2c5a; }
  .cv2 .sd h5 { margin: 26px 0 8px; font: 700 11px var(--doc); letter-spacing: 0.14em; text-transform: uppercase; color: #f7b32b; }
  .cv2 .sd h5:first-child { margin-top: 0; }
  .cv2 .pie { width: 120px; height: 120px; margin: 6px 0 10px; border-radius: 50%; background: conic-gradient(#f7b32b 0 35%, #e76f51 35% 60%, #8ecae6 60% 80%, #cdb4db 80%); }
  .cv2 .lg { font-size: 11px; color: #ccc; }
  .cv2 .lg i { display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 2px; }
  .cv2 .mn { padding: 44px 34px; font-size: 12.5px; line-height: 1.55; color: #333; }
  .cv2 .mn h3 { margin: 0; font: 700 34px/1 var(--doc); letter-spacing: -0.01em; color: #3b2c5a; }
  .cv2 .mn .tgl { margin: 6px 0 0; font-size: 13px; letter-spacing: 0.3em; text-transform: uppercase; color: #f7b32b; }
  .cv2 .mn h5 { margin: 24px 0 8px; display: flex; align-items: center; gap: 8px; font: 700 12px var(--doc); letter-spacing: 0.12em; text-transform: uppercase; color: #3b2c5a; }
  .cv2 .mn h5::after { content: ""; flex: 1; height: 2px; background: #f7b32b; }
  .cv2 .mn ul { margin: 4px 0; padding-left: 16px; list-style: disc; }

  /* the glass: it magnifies what the ATS reads, like the iOS text loupe */
  .lens {
    position: absolute; z-index: 6; left: -34px; right: -34px;
    top: calc(var(--y) - var(--h) / 2); height: var(--h);
    border-radius: 34px; overflow: hidden; pointer-events: none; background: #fff;
    box-shadow: 0 0 0 0.5px rgba(13, 14, 16, 0.25), 0 34px 60px -26px rgba(20, 20, 40, 0.55), 0 6px 16px rgba(0, 0, 0, 0.1);
  }
  .lens::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, 1), inset 0 -2px 0 rgba(255, 255, 255, 0.9), inset 0 0 0 1.5px rgba(255, 255, 255, 0.85), inset 0 0 22px 2px rgba(40, 50, 80, 0.16), inset 0 10px 18px -10px rgba(255, 255, 255, 0.9);
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0) 26%, rgba(255, 255, 255, 0) 78%, rgba(255, 255, 255, 0.35) 100%);
  }
  .lzc {
    position: absolute; left: 34px; width: calc(100% - 68px); height: var(--xh);
    top: calc(var(--h) / 2 - var(--yn) * var(--xh) / 100);
    transform: scale(1.32); transform-origin: 24px calc(var(--yn) * var(--xh) / 100);
    background: #fff;
  }
  .lzc .atx .bad { box-shadow: inset 0 -1.5px 0 rgba(224, 53, 43, 0.5); }

  .knob {
    position: absolute; z-index: 7; right: -60px; top: var(--y);
    width: 46px; height: 46px; margin-top: -23px; border-radius: 50%;
    display: grid; place-items: center; cursor: ns-resize; touch-action: none;
    background: rgba(255, 255, 255, 0.82);
    -webkit-backdrop-filter: blur(16px) saturate(1.6); backdrop-filter: blur(16px) saturate(1.6);
    box-shadow: 0 0 0 0.5px rgba(13, 14, 16, 0.12), 0 8px 22px -6px rgba(0, 0, 0, 0.35);
  }
  .knob svg { width: 18px; height: 18px; fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .knob:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  .tagu, .tagd { position: absolute; z-index: 7; left: -250px; width: 196px; text-align: right; font: 500 14px/1.35 var(--ui); color: var(--ink-3); pointer-events: none; }
  .tagu b, .tagd b { display: block; font-weight: 600; color: var(--ink); }
  .tagu { top: calc(var(--y) - 24px); }
  .tagd { top: calc(var(--y) + var(--h) / 2 + 12px); }

  .ac-grade { position: absolute; z-index: 6; right: 24px; top: 22px; }

  @media (min-width: 1000px) {
    .ac-hero .ac-stage { transform: scale(0.8); transform-origin: top center; margin-top: 34px; margin-bottom: -156px; }
    .ac-hero .knob { transform: scale(1.25); }
    .ac-hero .tagu, .ac-hero .tagd { font-size: 17px; }
  }

  /* ---------- scanning and the result ---------- */
  .ac-res { position: relative; max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 600px; gap: 64px; align-items: start; }
  .ac-res .ac-stage { width: auto; margin: 0; }
  .lft { position: relative; min-height: 700px; padding-top: 10px; }
  .fname { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; margin-bottom: 18px; padding: 6px 12px 6px 8px; border-radius: 999px; font-size: 13.5px; color: var(--ink-2); background: #fff; box-shadow: 0 0 0 1px rgba(13, 14, 16, 0.07); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .fname i { position: relative; flex: none; width: 18px; height: 22px; border-radius: 3px; background: #e9eae6; }
  .fname i::after { content: ""; position: absolute; right: 0; top: 0; border: 4px solid; border-color: #fff #fff #cfd1cb #cfd1cb; }
  .verd h1 { margin: 0; font: 700 46px/1.05 var(--ui); letter-spacing: -0.035em; color: var(--ink); text-wrap: balance; outline: none; }
  .verd p { margin: 14px 0 0; max-width: 420px; font-size: 17px; line-height: 1.5; color: var(--ink-3); }
  .verd p b { font-weight: 600; color: var(--ink); }
  .ac-again { margin: 12px 0 0; padding: 0; border: 0; background: none; font: 500 14.5px var(--ui); color: var(--ink-3); text-decoration: underline; text-decoration-color: rgba(13, 14, 16, 0.25); text-underline-offset: 3px; cursor: pointer; }
  .ac-again:hover { color: var(--ink); }

  .cnt { margin-top: 30px; }
  .cnt .n { font: 700 96px/1 var(--ui); letter-spacing: -0.05em; font-variant-numeric: tabular-nums; color: var(--ink); }
  .cnt .of { margin-left: 8px; font: 600 28px var(--ui); letter-spacing: -0.02em; color: var(--ink-3); }
  .cnt .now { display: block; min-height: 1.5em; margin-top: 14px; font-size: 17px; color: var(--ink-2); }
  .cnt .now.x { color: var(--pen); }

  .rns { position: relative; margin-top: 30px; }
  .rn { position: absolute; left: 0; max-width: 360px; font-size: 15px; line-height: 1.45; color: rgba(224, 53, 43, 0.85); }
  .rn b, .rnl b { display: block; font-weight: 600; color: var(--pen); }
  .rn small, .rnl small { margin-left: 6px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .rnl { display: none; }

  .c19 { margin-top: 26px; display: grid; gap: 20px; max-width: 430px; }
  .c19 h2 { margin: 0 0 6px; display: flex; justify-content: space-between; font: 600 15px var(--ui); color: var(--ink); }
  .c19 h2 span { font-weight: 500; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .c19 .r { display: grid; grid-template-columns: 22px 1fr auto; gap: 8px; padding: 5px 0; border-bottom: 1px solid rgba(13, 14, 16, 0.07); font-size: 14.5px; color: var(--ink-2); }
  .c19 .r i { font-style: normal; font-weight: 600; color: var(--pass); }
  .c19 .r.x, .c19 .r.x i { color: var(--pen); }
  .c19 .r em { font-style: normal; font-size: 13.5px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .c19 .r.x em { color: var(--pen); }

  /* ---------- a file dragged over the page ---------- */
  .ac-drop { position: fixed; inset: 12px; z-index: 80; display: none; place-items: center; border: 2px dashed rgba(13, 14, 16, 0.5); border-radius: 26px; background: rgba(243, 244, 241, 0.82); pointer-events: none; }
  .ac-drop.on { display: grid; }
  .ac-drop span { font: 600 22px var(--ui); color: var(--ink); }

  /* ---------- tablet and phone ---------- */
  @media (max-width: 999px) {
    .ac-hero h1 { font-size: 48px; }
    .ac-stage { width: auto; max-width: 720px; margin-top: 34px; }
    .ac-sheet { --h: 132px; }
    .ac-sheet.maya { height: 900px; }
    .lens { left: -8px; right: -8px; border-radius: 26px; }
    .lzc { left: 8px; width: calc(100% - 16px); }
    .knob { right: 14px; }
    .tagu, .tagd { left: 12px; width: auto; z-index: 8; padding: 3px 8px; border-radius: 8px; text-align: left; font-size: 12.5px; background: rgba(255, 255, 255, 0.88); }
    .tagu b, .tagd b { display: inline; }
    .tagu { top: calc(var(--y) - var(--h) / 2 - 34px); }
    .tagd { top: calc(var(--y) + var(--h) / 2 + 10px); }

    .ac-res { grid-template-columns: minmax(0, 1fr); gap: 26px; max-width: 720px; }
    .lft { min-height: 0; }
    .rns, .threads { display: none; }
    .rnl { display: grid; gap: 10px; margin: 20px 0 0; padding: 0; list-style: none; font-size: 14.5px; line-height: 1.45; color: rgba(224, 53, 43, 0.85); }
    .rnl b { display: inline; }
    .rnl small { margin-right: 6px; }
    .own.result .atx .they { display: block; margin: 6px 0 6px -10px; padding: 1px 0 1px 10px; border-left: 2px solid var(--pen); font: 500 12.5px/1.4 var(--ui); white-space: normal; color: var(--pen); }
    .cnt .n { font-size: 72px; }
  }
  @media (max-width: 560px) {
    padding-top: calc(88px + env(safe-area-inset-top, 0px));
    .ac-hero h1 { font-size: 40px; }
    .lede { font-size: 16.5px; }
    .ac-sheet.maya { height: 640px; }
    .ac-sheet.own, .own .lay.text { min-height: 520px; }
    .atx { padding: 28px 18px; font-size: 11px; }
    .lzc { transform: scale(1.14); }
    .cv2 { grid-template-columns: 112px 1fr; }
    .cv2 .sd { padding: 24px 10px; font-size: 9.5px; }
    .cv2 .sd h5 { font-size: 9px; letter-spacing: 0.08em; }
    .cv2 .mn { padding: 24px 14px; font-size: 10px; }
    .cv2 .mn h3 { font-size: 21px; }
    .cv2 .mn h5 { font-size: 10px; }
    .cv2 .pie { width: 66px; height: 66px; }
    .verd h1 { font-size: 32px; }
    .verd p { font-size: 16px; }
    .ac-grade { right: 4px; top: 4px; transform: scale(0.72); }
    .cnt .n { font-size: 60px; }
    .cnt .of { font-size: 22px; }
  }
`;

/* The pill's content is drawn by the shell, outside Root. */
export const PillBox = styled.div`
  .ac-err { color: var(--pen); }
  .ac-price { margin-left: 4px; opacity: 0.7; font-variant-numeric: tabular-nums; }

  &.ac-fixp { display: grid; gap: 10px; width: 100%; padding: 8px 4px 2px; }
  &.ac-fixp p { margin: 0; font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  &.ac-fixp p b { color: var(--ink); }
  .row2 { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
  .row2 small { flex: 1; font-size: 13px; color: var(--ink-3); }
  @media (max-width: 560px) {
    .ac-long { display: none; }
    &.ac-fixp p { font-size: 13.5px; }
    .row2 small { flex-basis: 100%; }
  }
`;
