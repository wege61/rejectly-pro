import styled from "styled-components";

/*
 * The homepage is the pitch: one resume stays on the desk and scrolling puts it through
 * the product. On a wide screen a sticky stage shows one chapter at a time; each chapter
 * below it is a screen of scroll that holds that chapter's text for screen readers and
 * search. On a narrow screen there is no stage: the chapters flow, each with its own sheet.
 */
export const WIDE = "(min-width: 1100px) and (min-height: 700px)";

export const HomeRoot = styled.div`
& .hm-story { position: relative; }
& .hm-stg { display: none; }

/* margin copy, shared by the stage and the inline chapters */
& .hm-mg { position: relative; }
& .hm-mg h1, & .hm-mg .t1 { margin: 0; font: 700 60px/1.02 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
& .hm-mg h2, & .hm-mg .t2 { margin: 0; font: 700 40px/1.06 var(--ui); letter-spacing: -.035em; text-wrap: balance; }
& .hm-mg p.s { margin: 18px 0 0; font-size: 17px; line-height: 1.55; color: var(--ink-2); max-width: 370px; }
& .hm-mg p.s b { color: var(--ink); font-weight: 600; }
& .hm-mg .fine { margin: 16px 0 0; font-size: 13.5px; color: var(--ink-3); }
& .hm-mg .fine b { font-weight: 500; color: var(--ink); }
& .hm-swap { animation: hm-in .5s var(--ease) both; }
@keyframes hm-in { from { opacity: 0; transform: translateY(14px); } }

/* margin notes, threaded to their lines */
& .hm-notes { position: relative; margin-top: 30px; }
& .n4 { position: absolute; left: 0; right: 0; font: 400 14.5px/1.42 var(--ui); color: var(--pen); animation: hm-ink .45s var(--ease) both; transition: top .3s var(--ease); }
& .n4 b { display: block; font-weight: 600; }
& .n4 small { display: block; font-size: 13px; color: var(--ink-3); }
& .n4.y { color: var(--ink); }
& .n4.y b::before { content: ""; display: inline-block; width: 9px; height: 9px; border-radius: 2px; background: var(--hl); margin-right: 7px; vertical-align: 1px; }
& .n4.done { color: var(--ink-3); }
& .n4.done b { text-decoration: line-through; text-decoration-color: var(--pen); text-decoration-thickness: 2px; }
@keyframes hm-ink { from { opacity: 0; filter: blur(2.5px); } }
& .hm-notes:not(.placed) .n4 { visibility: hidden; animation: none; }

/* the sheets */
& .hm-sw { position: relative; transform-origin: 50% 0; }
& .hm-sw .sheet { min-height: 690px; }
& .was .two { display: grid; grid-template-columns: 150px 1fr; gap: 22px; margin-top: 18px; }
& .was .side { background: #F1F2EF; padding: 12px; font-size: 12px; line-height: 1.5; }
& .was h3 { letter-spacing: .06em; }
& .was h4:first-child { margin-top: 0; }
& .was table { border-collapse: collapse; font-size: 12.5px; }
& .was td { border: 1px solid #ccc; padding: 3px 8px; }
& .was .who { font-size: 13px; color: #555; }
& .was .row { justify-content: flex-start; }
& .sheet:not(.red) .pn { text-decoration: none; }
& .xr { background: #FBFBF8; }
& .xray { font: 400 15px/1.95 var(--mono); color: #333; overflow-wrap: anywhere; }
& .xray .k2 { display: block; margin-bottom: 10px; color: var(--pencil); font-size: 11px; letter-spacing: .06em; }
& .xray s { color: var(--pen); text-decoration: none; background: rgba(224, 53, 43, .08); box-shadow: 0 2px 0 var(--pen); }
& .flip { position: absolute; z-index: 4; top: -50px; left: 50%; transform: translateX(-50%); display: flex; padding: 4px; border-radius: 999px; }
& .flip button { border: 0; background: none; padding: 7px 16px; border-radius: 999px; font: 500 13.5px var(--ui); color: var(--ink-2); cursor: pointer; white-space: nowrap; }
& .flip button[aria-pressed="true"] { background: #fff; color: var(--ink); font-weight: 600; box-shadow: 0 1px 3px rgba(13, 14, 16, .14); }
& .band4 { position: absolute; z-index: 4; top: -22px; left: 20px; display: inline-flex; align-items: baseline; gap: 10px; padding: 11px 18px; border-radius: 10px; background: #0D0E10; color: #fff; font: 600 15px var(--ui); box-shadow: 0 8px 20px -8px rgba(0, 0, 0, .5); animation: hm-band .6s var(--ease) both; }
& .band4 span { font-weight: 400; font-size: 13px; color: rgba(255, 255, 255, .6); }
@keyframes hm-band { from { transform: translateY(-30px); opacity: 0; } }
& .letter4 { font: 400 14px/1.62 var(--doc); padding: 70px 60px; }
& .letter4 h3 { font-size: 24px; }
& .letter4 .ct { border: 0; padding: 0; }
& .letter4 .dt { margin: 26px 0 16px; color: #555; }
& .letter4 p { margin: 0 0 14px; }
& .letter4 .split { margin: 6px -60px 18px; padding: 14px 60px; background: #F4F4F0; box-shadow: inset 0 8px 10px -8px rgba(0, 0, 0, .25), inset 0 -8px 10px -8px rgba(0, 0, 0, .25); font-size: 12.5px; color: #999; }
& .letter4 .split b { display: block; margin-bottom: 4px; font: 600 11px var(--ui); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
& .letter4 .split mark { color: #222; }
& .hm-sw .rc { width: 440px; margin: 0 auto; }

/* inline notes, on narrow screens */
& .inote { display: block; margin: 2px 0 8px -14px; padding: 1px 0 1px 12px; border-left: 2px solid var(--pen); font: 500 13px/1.4 var(--ui); color: var(--pen); }
& .inote.y { border-left-color: var(--hl); color: var(--ink); }
& .inote.done { border-left-color: var(--pencil); color: var(--ink-3); text-decoration: line-through; text-decoration-color: var(--pen); }

/* ---------- narrow: chapters flow ---------- */
& .hm-ci { padding: 0 22px; max-width: 640px; margin: 0 auto 70px; }
& .hm-stg + .hm-ci { padding-top: 104px; }
& .hm-ci .hm-mg h1 { font-size: 44px; }
& .hm-ci .hm-mg h2 { font-size: 32px; }
& .hm-ci .hm-mg p.s { max-width: none; font-size: 16px; }
& .hm-ci .hm-sheet { position: relative; margin-top: 30px; }
& .hm-ci .band4 { position: relative; top: 0; left: 0; margin: -6px 0 16px; }
& .hm-ci .rc { max-width: 440px; }
& .hm-ci .hm-cap { margin: 12px 0 0; font-size: 13.5px; line-height: 1.45; color: var(--pen); }
& .hm-ci .hm-lab { display: block; margin: 0 0 10px; font: 600 12px var(--mono); letter-spacing: .06em; color: var(--ink-3); text-transform: uppercase; }
& .hm-ci .hm-xr { margin-top: 26px; }
@media (max-width: 560px) {
  & .hm-ci { padding: 0 16px; }
  & .hm-ci .hm-mg h1 { font-size: 38px; }
  & .hm-ci .hm-mg h2 { font-size: 29px; }
  & .hm-ci .sheet { padding: 34px 22px; font-size: 12.5px; }
  & .hm-ci .sheet h3 { font-size: 22px; }
  & .hm-ci .letter4 .split { margin: 6px -22px 18px; padding: 14px 22px; }
  & .hm-ci .pgr { top: 18px; right: 14px; }
  & .hm-ci .gr { width: 64px; height: 52px; }
  & .hm-ci .gr b { font-size: 22px; }
  & .hm-ci .band4 span { display: none; }
  & .was .two { grid-template-columns: 1fr; gap: 14px; }
  & .xray { font-size: 13px; }
  & .rc { padding: 28px 22px 40px; font-size: 13px; }
}

/* ---------- wide: the sticky stage ---------- */
@media ${WIDE} {
  & .hm-stg {
    position: sticky;
    top: 0;
    height: 100vh;
    display: grid;
    grid-template-columns: 380px 560px;
    justify-content: center;
    gap: 110px;
    align-items: start;
    padding-top: max(124px, calc(50vh - 340px));
    overflow: hidden;
  }
  & .hm-stg .hm-mg { padding-top: 34px; }
  & .hm-ci { height: 100vh; max-width: none; margin: 0; padding: 0; }
  & .hm-stg + .hm-ci { margin-top: -100vh; padding: 0; }
  & .hm-ci > * { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  & .hm-ci .hm-sheet, & .hm-ci .hm-xr { display: none; }
}

/* ---------- after the story ---------- */
& .hm-after { padding: 80px 40px 210px; }
& .hm-rules { max-width: 1050px; margin: 0 auto; display: grid; grid-template-columns: 380px 1fr; gap: 110px; align-items: start; }
& .hm-rules h2 { margin: 0; font: 700 40px/1.06 var(--ui); letter-spacing: -.035em; }
& .hm-rules p.s { margin: 16px 0 0; font-size: 17px; line-height: 1.55; color: var(--ink-2); }
& .hm-rules .sheet { padding: 48px 54px; font-size: 14.5px; }
& .rule { padding: 16px 0; border-bottom: 1px solid #eee; }
& .rule:last-child { border: 0; }
& .rule .t { margin-bottom: 6px; font: 600 12px var(--ui); letter-spacing: .06em; text-transform: uppercase; color: var(--ink-3); }
& .rule del { color: #888; text-decoration: none; background: linear-gradient(var(--pen), var(--pen)) 0 55% / 100% 2px no-repeat; }
& .rule ins { display: block; margin-top: 2px; text-decoration: none; color: #111; }
& .rule ins::before { content: "→ "; color: var(--pencil); }
& .hm-end { max-width: 760px; margin: 130px auto 0; text-align: center; }
& .hm-end h2 { margin: 0; font: 700 72px/1 var(--ui); letter-spacing: -.05em; }
& .hm-end p { margin: 18px 0 0; font-size: 17px; color: var(--ink-3); }
& .hm-end .pb-btn { margin-top: 28px; }
& .hm-foot { margin-top: 120px; }
@media (max-width: 1099px) {
  & .hm-after { padding: 20px 22px 190px; }
  & .hm-rules { grid-template-columns: minmax(0, 1fr); gap: 30px; max-width: 640px; }
}
@media (max-width: 560px) {
  & .hm-after { padding: 20px 16px 190px; }
  & .hm-rules .sheet { padding: 30px 22px; }
  & .hm-rules h2 { font-size: 32px; }
  & .hm-end { margin-top: 90px; }
  & .hm-end h2 { font-size: 50px; }
}
@media (prefers-reduced-motion: reduce) {
  & .hm-swap, & .n4, & .band4 { animation: none; }
}
`;
