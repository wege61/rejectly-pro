import styled from "styled-components";

/* The role story, inside the public shell (tokens from Public.styles). */
export const Root = styled.div`
  padding: calc(104px + env(safe-area-inset-top, 0px)) max(20px, env(safe-area-inset-right, 0px)) 40px max(20px, env(safe-area-inset-left, 0px));
  @media (max-width: 560px) { padding-top: calc(84px + env(safe-area-inset-top, 0px)); }
  .rs { max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 640px; gap: 64px; align-items: start; }
  .rs-top h1 { margin: 0; font: 700 54px/1.05 var(--ui); letter-spacing: -0.04em; color: var(--ink); text-wrap: balance; }
  .rs-role { position: relative; display: inline-block; }
  .rolebtn { display: inline; padding: 0; border: 0; background: none; font: inherit; letter-spacing: inherit; color: inherit; cursor: pointer; text-decoration: underline; text-decoration-thickness: 3px; text-decoration-color: rgba(13, 14, 16, 0.22); text-underline-offset: 8px; }
  .rolebtn svg { display: inline-block; width: 0.48em; height: 0.48em; margin-left: 6px; fill: none; stroke: var(--ink-3); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; transform: translateY(0.02em); }
  .rmenu { position: absolute; z-index: 30; left: 0; top: 100%; margin-top: 10px; width: 280px; max-height: 60vh; overflow: auto; padding: 6px; border-radius: 16px; background: rgba(255, 255, 255, 0.9); -webkit-backdrop-filter: blur(24px) saturate(1.8); backdrop-filter: blur(24px) saturate(1.8); box-shadow: 0 0 0 0.5px rgba(13, 14, 16, 0.14), 0 24px 50px -16px rgba(0, 0, 0, 0.35); animation: rs-pop 0.22s cubic-bezier(0.2, 0.8, 0.2, 1) both; transform-origin: top left; }
  .rmenu a { display: flex; justify-content: space-between; padding: 9px 12px; border-radius: 10px; font: 500 16px/1.2 var(--ui); letter-spacing: 0; color: var(--ink); text-decoration: none; }
  .rmenu a:hover { background: rgba(13, 14, 16, 0.04); }
  .rmenu a[aria-current] { font-weight: 600; background: rgba(13, 14, 16, 0.06); }
  .rmenu a[aria-current]::after { content: "✓"; color: var(--ink-2); }
  @keyframes rs-pop { from { opacity: 0; transform: scale(0.94); } }
  .rs-top .lede { margin: 16px 0 0; max-width: 440px; font-size: 18px; line-height: 1.5; color: var(--ink-3); }

  /* the captions: each is one screen on desktop */
  .cap { min-height: 82vh; padding-top: 72px; opacity: 0.32; transition: opacity 0.4s; }
  .cap.on { opacity: 1; }
  .cap:first-of-type { min-height: 60vh; padding-top: 52px; }
  .cap:last-child { min-height: 70vh; }
  .cap .of { margin: 0; font-size: 15px; color: var(--ink-3); }
  .cap h2 { margin: 8px 0 0; font: 700 36px/1.08 var(--ui); letter-spacing: -0.03em; color: var(--ink); text-wrap: balance; }
  .cap .cp { margin: 14px 0 0; max-width: 440px; font-size: 17px; line-height: 1.5; color: var(--ink-2); }
  .fx { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 14px; max-width: 440px; }
  .fx li { display: grid; grid-template-columns: 44px 1fr; gap: 10px; font-size: 15px; line-height: 1.42; color: var(--ink-2); }
  .fx li b { display: block; font-weight: 600; color: var(--ink); }
  .fx li em { font-style: normal; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--pass); }
  .fx .bf { display: block; margin-top: 2px; color: var(--ink-3); text-decoration: line-through; text-decoration-color: rgba(224, 53, 43, 0.6); }

  /* the search: what a recruiter types, run on this page */
  .qx { margin-top: 26px; max-width: 460px; }
  .qx small { display: block; margin-bottom: 8px; font-size: 14px; color: var(--ink-3); }
  .qbox { padding: 14px 16px; border-radius: 14px; background: #fff; box-shadow: 0 0 0 1px rgba(13, 14, 16, 0.08), 0 10px 24px -18px rgba(0, 0, 0, 0.3); font: 500 15px/1.75 var(--ui); color: var(--ink-2); }
  .qbox .op { margin: 0 3px; font-size: 13px; font-weight: 400; color: var(--ink-3); }
  .qbox .tm { padding: 1px 3px; border-radius: 4px; white-space: nowrap; }
  .qbox .tm.y { color: var(--ink); background: var(--hl); }
  .qbox .gp.no { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.2px; text-underline-offset: 4px; }
  .qres { margin: 12px 0 0; font-size: 15px; line-height: 1.45; color: var(--ink-2); }
  .qres b { font-weight: 600; }
  .qres.no b { color: var(--pen); }
  .qres.ok b { color: var(--pass); }
  .qsrc { margin: 10px 0 0; font-size: 13px; line-height: 1.45; color: var(--ink-3); }

  /* the application questions */
  .kq { list-style: none; margin: 24px 0 0; padding: 0; max-width: 460px; border-radius: 16px; overflow: hidden; background: #fff; box-shadow: 0 0 0 1px rgba(13, 14, 16, 0.08), 0 10px 24px -18px rgba(0, 0, 0, 0.3); }
  .kq li { padding: 12px 16px; border-top: 1px solid rgba(13, 14, 16, 0.07); font-size: 15px; line-height: 1.4; color: var(--ink); }
  .kq li:first-child { border-top: 0; }
  .kq li span { display: block; margin-top: 3px; font-size: 13.5px; color: var(--ink-3); }

  /* the sheet */
  .rs-r { position: sticky; top: 84px; display: flex; justify-content: flex-end; }
  .rs-stick { width: 100%; }
  .rs-inline { display: none; }
  .rs-sheet { position: relative; }
  .rpgw { position: relative; width: 100%; }
  .rpg { position: absolute; left: 0; top: 0; width: 640px; min-height: 828px; overflow: hidden; transform-origin: 0 0; background: #fff; box-shadow: var(--sheet-sh); animation: rs-swap 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  @keyframes rs-swap { from { opacity: 0.3; filter: blur(3px); } }
  @media (prefers-reduced-motion: reduce) { .rpg { animation: none; } }
  .rs-grade { position: absolute; z-index: 6; right: 18px; top: 16px; }
  .was { position: absolute; z-index: 6; right: 100px; top: 34px; font: 700 20px var(--ui); color: var(--pen); font-variant-numeric: tabular-nums; }
  .was::after { content: ""; position: absolute; left: -4px; right: -4px; top: 50%; height: 2px; background: var(--pen); transform: rotate(-12deg); }

  /* the finished page: what a recruiter prints. Helvetica-like, about 10.5pt at letter size. */
  .rx { padding: 38px 46px; font: 400 var(--fs, 10.6px)/1.42 "Helvetica Neue", Helvetica, Arial, sans-serif; color: #1b1c1f; }
  .rx h3 { margin: 0; font-size: 21px; font-weight: 700; letter-spacing: -0.01em; }
  .rx .hl1 { margin-top: 1px; font-size: 1.13em; color: #333; }
  .rx .ctc { margin-top: 3px; color: #333; }
  .rx h4 { margin: 11px 0 4px; padding-bottom: 2px; border-bottom: 0.8px solid #1b1c1f; font-size: 1em; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
  .rx .rw { display: flex; justify-content: space-between; gap: 12px; }
  .rx .rw b { font-weight: 700; }
  .rx .rw span { white-space: nowrap; }
  .rx .sb { color: #333; }
  .rx ul { margin: 2px 0 4px; padding-left: 13px; list-style: disc; }
  .rx li { margin: 1px 0; }
  .rx p { margin: 0; }
  .rx .sk { display: grid; grid-template-columns: 74px 1fr; gap: 6px; }
  .rx .sk b { font-weight: 700; }
  .rxm { color: inherit; background: var(--hl); border-radius: 2px; box-shadow: 0 0 0 1.5px var(--hl); }
  .rxc { background: linear-gradient(transparent 86%, rgba(13, 14, 16, 0.28) 86%, rgba(13, 14, 16, 0.28) 96%, transparent 96%); }

  /* the first draft: a designed two-column template */
  .r0 { display: grid; grid-template-columns: 200px 1fr; height: 100%; font: 400 10.5px/1.5 "Avenir Next", "Helvetica Neue", Arial, sans-serif; color: #2b2b33; }
  .r0 .sd { padding: 42px 20px; color: #ece8f4; background: #3b2c5a; }
  .r0 .sd h5 { margin: 18px 0 6px; font-size: 9px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #f5c451; }
  .r0 .sd h5:first-child { margin-top: 0; }
  .r0 .ic { display: grid; grid-template-columns: 14px 1fr; gap: 6px; align-items: center; margin: 3px 0; overflow-wrap: anywhere; }
  .r0 .ic i { width: 12px; height: 12px; border-radius: 50%; background: #f5c451; opacity: 0.9; }
  .r0 .bars div { margin: 5px 0; }
  .r0 .bars s { display: block; height: 5px; margin-top: 3px; border-radius: 3px; text-decoration: none; background: linear-gradient(90deg, #f5c451 var(--w), rgba(255, 255, 255, 0.18) var(--w)); }
  .r0 .mn { padding: 40px 28px; }
  .r0 .mn h3 { margin: 0; font-size: 27px; font-weight: 700; letter-spacing: -0.01em; color: #3b2c5a; }
  .r0 .mn .rtg { margin-top: 2px; font-size: 10px; letter-spacing: 0.3em; text-transform: uppercase; color: #e0a82e; }
  .r0 .mn h5 { margin: 15px 0 5px; display: flex; align-items: center; gap: 8px; font-size: 10px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #3b2c5a; }
  .r0 .mn h5::after { content: ""; flex: 1; height: 1.5px; background: #e0a82e; }
  .r0 .mn ul { margin: 2px 0 4px; padding-left: 14px; list-style: disc; }
  .r0 .mn b { color: #3b2c5a; }
  .r0 .dt { color: #888; }

  /* full size, on a phone */
  .rs-full { position: fixed; inset: 0; z-index: 90; overflow: auto; padding: 64px 12px 24px; background: rgba(243, 244, 241, 0.97); -webkit-overflow-scrolling: touch; }
  .rs-fullpg { width: 640px; min-height: 828px; margin: 0 auto; background: #fff; box-shadow: var(--sheet-sh); }
  .rs-fullpg .r0 { min-height: 828px; }
  .rs-close { position: fixed; top: max(14px, env(safe-area-inset-top)); right: 14px; height: 40px; padding: 0 16px; border: 0; border-radius: 999px; font: 600 15px var(--ui); color: #fff; background: var(--ink); }

  /* tablet and phone: each caption carries its own page */
  @media (max-width: 999px) {
    .rs { grid-template-columns: minmax(0, 1fr); gap: 0; max-width: 720px; }
    .rs-r { display: none; }
    .rs-inline { display: block; margin-top: 26px; }
    .cap, .cap:first-of-type, .cap:last-child { min-height: 0; padding-top: 56px; opacity: 1; }
    .rs-top h1 { font-size: 44px; }
    .cap h2 { font-size: 28px; }
    .rpgw { cursor: zoom-in; }
  }
  @media (min-width: 561px) { .tapr { display: none; } }
  @media (max-width: 560px) {
    .rs-top h1 { font-size: 34px; }
    .rs-top .lede, .cap .cp { font-size: 16px; }
    .rs-grade { right: -2px; top: -2px; transform: scale(0.66); }
    .was { right: 62px; top: 16px; font-size: 15px; }
    .tapr { margin: 10px 0 0; text-align: center; font-size: 13px; color: var(--ink-3); }
    .qbox { font-size: 14px; }
  }
`;
