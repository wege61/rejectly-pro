import styled from "styled-components";
import { Shell } from "../Shell";

export const PricingRoot = styled(Shell)`
.top { padding: 22vh 0 6vh; }
.rc .stage { height: 100%; max-width: 1200px; margin: 0 auto; padding: 80px 32px 110px; display: grid; grid-template-columns: minmax(0, 1fr) 460px; gap: 64px; align-items: center; }
.big { font: 700 clamp(110px, 15vw, 230px)/.86 var(--ui); letter-spacing: -.06em; font-variant-numeric: tabular-nums; }
.big small { display: block; margin-top: 18px; font: 600 clamp(22px, 2.2vw, 30px)/1.2 var(--ui); letter-spacing: -.02em; color: var(--ink-2); }
.cnt { margin-bottom: 22px; font: 600 20px var(--ui); color: var(--ink-3); }
.cnt b { color: var(--ink); }

/* the receipt: printed top down as you scroll */
.rw { position: relative; justify-self: end; width: 460px; }
.slot { height: 14px; border-radius: 7px; background: #1a1b1e; box-shadow: inset 0 3px 6px rgba(0,0,0,.6); }
.rcpt { position: relative; margin: -7px 14px 0; padding: 26px 26px 30px; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 30px 60px -30px rgba(30,25,15,.45); font: 400 16px/1.5 var(--ui); clip-path: inset(0 0 calc(100% - var(--show, 100%)) 0); }
.rcpt::after { content: ""; position: absolute; left: 0; right: 0; bottom: -8px; height: 8px; background: linear-gradient(-45deg, transparent 6px, #fff 6px) 0 0 / 12px 8px, linear-gradient(45deg, transparent 6px, #fff 6px) 0 0 / 12px 8px; }
.rcpt h4 { margin: 0; font: 700 17px var(--ui); }
.rcpt .d { color: var(--ink-3); font-size: 13px; }
.rcpt hr { margin: 14px 0; border: 0; border-top: 1px dashed rgba(13,14,16,.25); }
.ln { position: relative; display: flex; justify-content: space-between; gap: 12px; padding: 3px 0; }
.ln.free span:last-child { color: var(--pass); font-weight: 600; }
.ln.opt { padding: 7px 0; }
.ln.tot { margin-top: 4px; font: 700 20px var(--ui); }
.rcpt .k { margin: 6px 0 2px; font-size: 13px; color: var(--ink-3); }
.fine { margin-top: 12px; font-size: 12.5px; line-height: 1.45; color: var(--ink-3); }
.rcpt svg.mk { z-index: 2; }
.note { position: absolute; width: 190px; font: 400 18px/1.22 var(--hand); color: var(--pen); opacity: 0; transition: opacity .3s; }
.note b { display: block; font-weight: 700; }

/* the three answers people want before paying */
.qs { padding: 14vh 0 12vh; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 48px; }
.qs p { margin: 0; font-size: 16px; color: var(--ink-3); }
.qs b { display: block; margin-top: 6px; font: 700 clamp(30px, 3.6vw, 52px)/1 var(--ui); letter-spacing: -.04em; color: var(--ink); }
.qs span { display: block; margin-top: 12px; color: var(--ink-2); }

@media (max-width: 999px) {
  .rc .stage { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; gap: 18px; padding: 74px 22px 100px; align-items: start; }
  .big { font-size: 96px; } .big small { font-size: 20px; margin-top: 10px; }
  .cnt { margin-bottom: 8px; font-size: 17px; }
  .rw { justify-self: center; transform-origin: 50% 0; }
  .note { display: none; }
  .qs { grid-template-columns: minmax(0, 1fr); gap: 34px; }
}
@media (max-width: 600px) { #pill .tx { display: none; } #pill .stp { margin-right: auto; } }
`;
