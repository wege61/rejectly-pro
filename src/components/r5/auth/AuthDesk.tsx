"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useState, type FormEvent, type ReactNode } from "react";
import styled from "styled-components";
import { ROUTES } from "@/lib/constants";
import { clamp, out } from "../kit";
import { Shell, useKit } from "../Shell";

/*
 * Log in, sign up and the password pages: no form, the pill is the form. It sits in the middle
 * of the screen; the edges of your papers peek up from the bottom. When you're in, the words go
 * up, the pill drops to where it lives in the app, and the papers rise: the pill that lets you in
 * is the pill you work with.
 */

export const GoogleMark = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
    <path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

/** The way in: the pill drops, the papers rise, then a full load so every part of the app sees the new session. */
export function useLeave() {
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback((href: string) => {
    setLeaving(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => (window.location.href = href), reduce ? 0 : 900);
  }, []);
  return { leaving, leave };
}

/** Terms and privacy, small, under every auth pill. */
export const AuthLegal = () => (
  <span className="leg">
    <Link href={ROUTES.PUBLIC.TERMS}>Terms</Link>
    <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy</Link>
    <a href="mailto:hello@rejectly.pro">hello@rejectly.pro</a>
  </span>
);

const Root = styled(Shell)`
min-height: 100vh; min-height: 100svh; overflow: hidden;
.au { min-height: 100vh; min-height: 100svh; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; justify-items: center; gap: 0; padding: 110px 20px 190px; text-align: center; }
.ahd { transition: opacity .45s, transform .7s var(--ease); }
.ahd .k { margin: 0 0 14px; font-size: 14px; color: var(--ink-3); }
.ahd h1 { margin: 0; font: 700 clamp(42px, 6vw, 76px)/1.02 var(--ui); letter-spacing: -.045em; text-wrap: balance; }
.ahd h1 .w { position: relative; display: inline-block; }
.ahd > p:last-child { margin: 14px auto 0; max-width: 460px; font-size: 18px; line-height: 1.5; color: var(--ink-3); }
.ahd > p b { color: var(--ink-2); font-weight: 600; }

/* the pill, in the middle: the form itself */
.pill.mid { position: relative; left: auto; bottom: auto; transform: none; margin-top: 34px; width: min(520px, 100%); text-align: left; transition: transform .8s cubic-bezier(.6, 0, .2, 1); }
.pill .pane { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; animation: k-swap .35s var(--ease) both; }
.pill input { flex: 1; width: 0; min-width: 0; height: 48px; border: 0; background: transparent; font: 400 17px var(--ui); color: var(--ink); outline: none; }
.pill input::placeholder { color: #A3A6AD; }
.pill .who { flex: none; display: inline-flex; align-items: center; height: 34px; max-width: 46%; padding: 0 12px; border: 0; border-radius: 999px; background: rgba(13,14,16,.06); font: 500 13.5px var(--ui); color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.pill .show { flex: none; border: 0; background: none; padding: 0 6px; font: 500 13.5px var(--ui); color: var(--ink-3); cursor: pointer; }
.pill .sp { display: none; }
.err { min-height: 22px; margin-top: 12px; max-width: 520px; font-size: 14.5px; color: var(--pen); }
.err a { color: inherit; font-weight: 600; }
.afoot { display: grid; justify-items: center; gap: 16px; margin-top: 6px; font-size: 15px; color: var(--ink-3); transition: opacity .4s; }
.afoot .or { font-size: 13px; color: var(--pencil); }
.afoot .g { display: inline-flex; align-items: center; gap: 10px; height: 48px; padding: 0 22px; border: 0; border-radius: 999px; font: 600 15px var(--ui); color: var(--ink); cursor: pointer; }
.afoot .g:disabled { opacity: .6; cursor: default; }
.afoot .g svg { width: 18px; height: 18px; }
.afoot a { color: var(--ink); font-weight: 600; text-decoration: underline; text-decoration-color: rgba(13,14,16,.25); text-underline-offset: 4px; }
.afoot .ok { color: #1f7a4d; }
.afoot small { max-width: 380px; font-size: 12.5px; line-height: 1.5; color: var(--pencil); }
.afoot small a { color: inherit; font-weight: 400; }
.afoot .leg { margin-top: 4px; font-size: 12.5px; color: var(--pencil); }
.afoot .leg a { color: inherit; font-weight: 400; text-decoration: none; margin: 0 6px; }
.bar .rt a.aux { white-space: nowrap; font: 500 14.5px var(--ui); color: var(--ink-2); text-decoration: none; padding: 9px 16px; border-radius: 999px; }
.bar .rt a.aux:hover { color: var(--ink); }

/* your desk, peeking up from the bottom edge: the resume, a job, a letter */
.peek { position: fixed; left: 50%; bottom: 0; width: 600px; height: 130px; transform: translateX(-50%); pointer-events: none; transition: transform 1s cubic-bezier(.6, 0, .2, 1), opacity .6s .3s; }
.peek i { position: absolute; left: 50%; bottom: -330px; width: 420px; height: 440px; margin-left: -210px; background: #fff; box-shadow: 0 -1px 0 rgba(0,0,0,.04), 0 -10px 30px -18px rgba(0,0,0,.35); }
.peek i:nth-child(1) { transform: translate(-160px, 34px) rotate(-5deg); }
.peek i:nth-child(2) { transform: translate(160px, 30px) rotate(4deg); bottom: -14px; width: 300px; height: 64px; margin-left: -150px; border-radius: 10px 10px 0 0; background: var(--ink); }
.peek i:nth-child(3) { transform: rotate(-.6deg); }
.peek i:nth-child(1)::after { content: ""; position: absolute; left: 30px; right: 30px; top: 28px; height: 60px; background: linear-gradient(#e4e4e4,#e4e4e4) 0 0/60% 7px no-repeat, linear-gradient(#eee,#eee) 0 20px/90% 5px no-repeat, linear-gradient(#eee,#eee) 0 34px/80% 5px no-repeat; }
.peek i:nth-child(2)::before { content: ""; position: absolute; left: 18px; top: 18px; width: 120px; height: 6px; border-radius: 3px; background: rgba(255,255,255,.55); }
.peek i:nth-child(2)::after { content: ""; position: absolute; left: 18px; top: 32px; width: 70px; height: 5px; border-radius: 3px; background: rgba(255,255,255,.3); }
.peek i:nth-child(3)::after { content: ""; position: absolute; left: 34px; right: 34px; top: 30px; height: 70px; background: linear-gradient(#ccc,#ccc) 0 0/45% 10px no-repeat, linear-gradient(#e6e6e6,#e6e6e6) 0 22px/70% 5px no-repeat, linear-gradient(#111,#111) 0 42px/100% 1.5px no-repeat, linear-gradient(#eee,#eee) 0 58px/85% 5px no-repeat; }

/* in: the words go up, the pill goes down, the desk comes up */
&.in .ahd { opacity: 0; transform: translateY(-40px); }
&.in .afoot, &.in .err { opacity: 0; }
&.in .pill.mid { transform: translateY(var(--drop, 30vh)); }
&.in .peek { transform: translate(-50%, -300px); opacity: 0; }

@media (max-width: 999px) {
  .peek { width: 100%; }
  .peek i { width: 300px; margin-left: -150px; }
  .peek i:nth-child(1) { transform: translate(-90px, 34px) rotate(-5deg); }
  .peek i:nth-child(2) { width: 220px; margin-left: -110px; transform: translate(80px, 30px) rotate(4deg); }
  .ahd > p:last-child { font-size: 16px; }
}
@media (max-width: 600px) {
  .au { padding-bottom: 150px; }
  .pill .show { display: none; }
  .pill .hp { display: none; }
  .pill .sp { display: inline; }
  .pill.mid { padding-left: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .pill.mid, .peek, .ahd { transition: none; }
}
`;

export function AuthDesk({
  aux,
  kicker,
  title,
  lead,
  onSubmit,
  pill,
  error,
  foot,
  leaving = false,
  step = "",
}: {
  aux?: { href: string; label: string };
  kicker?: string;
  title: [string, string, string];
  lead?: ReactNode;
  onSubmit: (e: FormEvent) => void;
  pill: ReactNode;
  error?: ReactNode;
  foot?: ReactNode;
  leaving?: boolean;
  step?: string;
}) {
  const [a, word, b] = title;

  // a pencil line under the last word, drawn each time the words change
  const ref = useKit(
    (kit, root) => {
      const w = root.querySelector<HTMLElement>(".ahd h1 .w");
      if (!w) return;
      const t0 = performance.now();
      kit.mark(w, "under", { cls: "pencil", w: 3, off: -4, seed: word.length + 3, when: () => out(clamp((performance.now() - t0 - 350) / 600, 0, 1)) });
    },
    [a, word, b],
  );

  // the cursor goes in the pill's field whenever the pill changes step (not on touch: no keyboard jumping up)
  useLayoutEffect(() => {
    const el = document.querySelector<HTMLInputElement>(".au .pill input:not([hidden]):not([readonly])");
    if (el && window.matchMedia("(hover: hover)").matches) el.focus({ preventScroll: true });
  }, [step]);

  // how far the pill falls to land where it lives at the bottom of the screen
  useLayoutEffect(() => {
    if (!leaving) return;
    const p = document.querySelector<HTMLElement>(".au .pill");
    if (!p) return;
    const r = p.getBoundingClientRect();
    p.style.setProperty("--drop", `${Math.max(0, window.innerHeight - 22 - r.bottom)}px`);
  }, [leaving]);

  return (
    <Root
      current=""
      rootRef={ref}
      bar="bare"
      className={leaving ? "in" : ""}
      aux={
        aux && (
          <Link className="aux" href={aux.href}>
            {aux.label}
          </Link>
        )
      }
    >
      <form className="au" onSubmit={onSubmit} noValidate>
        <div className="ahd">
          {kicker && <p className="k">{kicker}</p>}
          <h1>
            {a.trimEnd()} <span className="w">{word}</span>
            {b}
          </h1>
          {lead && <p>{lead}</p>}
        </div>
        <div className="pill glass mid">
          <div className="pane" key={step}>
            {pill}
          </div>
        </div>
        <div className="err" role="alert">
          {error}
        </div>
        {foot && <div className="afoot">{foot}</div>}
      </form>
      <div className="peek" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </Root>
  );
}
