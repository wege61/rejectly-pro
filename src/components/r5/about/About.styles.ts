import styled from "styled-components";
import { Shell } from "../Shell";

export const AboutRoot = styled(Shell)`
/* the pile of polite noes */
.pile .stage { position: relative; height: 100%; }
.pile h1 { position: absolute; left: 0; right: 0; top: 15vh; padding: 0 32px; text-align: center; z-index: 3; }
.pile h1 .l2 { display: block; color: var(--ink); }
.slips { position: absolute; left: 50%; top: 54%; width: 0; height: 0; }
.slip { position: absolute; width: 330px; padding: 18px 20px 20px; margin: -90px 0 0 -165px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 24px 44px -26px rgba(30,25,15,.5); font: 400 14px/1.5 var(--ui); color: #3a3c41; will-change: transform; }
.slip small { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12px; color: var(--ink-3); }
.slip svg.mk { z-index: 2; }
.why { position: absolute; z-index: 4; font: 700 clamp(60px, 7vw, 104px)/1 var(--hand); color: var(--pen); opacity: 0; will-change: transform, opacity; }
.why svg { position: absolute; left: -30%; top: -30%; width: 160%; height: 160%; overflow: visible; }
.so { position: absolute; left: 0; right: 0; bottom: 15vh; text-align: center; padding: 0 24px; opacity: 0; }
.so b { display: block; font: 700 clamp(30px, 3.6vw, 52px)/1.05 var(--ui); letter-spacing: -.04em; }
.so span { display: block; margin: 12px auto 0; max-width: 560px; font-size: 19px; color: var(--ink-2); }

/* the letter we wished we'd gotten */
.lt { padding: 16vh 0 10vh; }
.lt .head { max-width: 640px; }
.lgrid { margin-top: 9vh; display: grid; grid-template-columns: 240px minmax(0, 660px) minmax(0, 1fr); gap: 40px; align-items: start; }
.letter { grid-column: 2; padding: 64px 70px 70px; background: #fff; box-shadow: var(--sheet-sh); font: 400 18px/1.7 var(--ui); color: #26282c; }
.letter .from { display: flex; justify-content: space-between; font-size: 14px; color: var(--ink-3); margin-bottom: 36px; }
.letter p { margin: 0 0 18px; }
.letter .sig { margin-top: 30px; font: 700 34px/1 var(--hand); color: var(--ink); transform: rotate(-3deg); transform-origin: 0 50%; }
.letter .sig small { display: block; margin-top: 8px; font: 400 14px var(--ui); color: var(--ink-3); transform: rotate(3deg); }
.margin { grid-column: 1; grid-row: 1; position: relative; }
.margin .pc { position: absolute; right: 0; width: 220px; text-align: right; }
.end { padding: 6vh 0 12vh; text-align: center; }
.end p { margin: 0 auto; max-width: 560px; color: var(--ink-2); }

@media (max-width: 999px) {
  .slip { width: 270px; margin: -80px 0 0 -135px; font-size: 13px; }
  .lgrid { grid-template-columns: minmax(0, 1fr); }
  .letter { grid-column: 1; padding: 36px 28px; font-size: 17px; }
  .margin { display: none; }
  .letter .inl { display: block; margin: -6px 0 18px; }
}
@media (min-width: 1000px) { .letter .inl { display: none; } }
`;
