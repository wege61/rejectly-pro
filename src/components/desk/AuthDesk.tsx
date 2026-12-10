"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DeskRoot } from "./Desk.styles";
import { PaperFonts } from "@/components/paper/PaperFix.styles";
import { ROUTES } from "@/lib/constants";

/*
 * Log in, sign up and the password pages: no form, one pill. The pill sits in the middle of the
 * desk; the edges of your papers wait at the bottom of the screen. When you're in, the pill drops
 * to where it lives in the app and the papers rise: the pill that lets you in is the pill you work
 * with.
 */

export const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/** The pill's leave: drop it to the bottom of the screen, raise the papers, then go. */
export function useLeave() {
  const [leaving, setLeaving] = useState(false);
  const leave = useCallback((href: string) => {
    const pill = document.querySelector<HTMLElement>(".dk-aupill");
    if (pill) {
      const r = pill.getBoundingClientRect();
      pill.style.setProperty("--drop", `${Math.max(0, window.innerHeight - 24 - r.bottom)}px`);
    }
    setLeaving(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A full load, so every part of the app sees the new session.
    window.setTimeout(() => (window.location.href = href), reduce ? 0 : 720);
  }, []);
  return { leaving, leave };
}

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
  const [a, mark, b] = title;
  const root = useRef<HTMLDivElement>(null);
  // Put the cursor in the pill's field whenever the pill changes step.
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLInputElement>(".dk-aupill input:not([type=hidden])");
    if (el && window.matchMedia("(hover: hover)").matches) el.focus({ preventScroll: true });
  });
  return (
    <DeskRoot ref={root} className={`dk-auth ${leaving ? "dk-in" : ""}`}>
      <PaperFonts />
      <header className="dk-bar">
        <Link className="dk-mark" href={ROUTES.PUBLIC.HOME}>
          Rejectly<i aria-hidden="true" />
        </Link>
        <span />
        <span className="dk-me">
          {aux && (
            <Link className="dk-cr" href={aux.href}>
              {aux.label}
            </Link>
          )}
        </span>
      </header>
      <main className="dk-desk" id="dk-desk">
        <form className="dk-au" onSubmit={onSubmit} noValidate>
          <div className="dk-auhd">
            {kicker && <p className="dk-auk">{kicker}</p>}
            <h1>
              {a}
              <em>{mark}</em>
              {b}
            </h1>
            {lead && <p>{lead}</p>}
          </div>
          <div className="dk-pill dk-aupill">
            <div className="dk-pane" key={step}>
              {pill}
            </div>
          </div>
          <div className="dk-auerr" role="alert">
            {error}
          </div>
          {foot && <div className="dk-aufoot">{foot}</div>}
        </form>
        <div className="dk-aupeek" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </main>
    </DeskRoot>
  );
}

/** Terms and privacy, small, under every auth pill. */
export const AuthLegal = () => (
  <span className="dk-auleg">
    <Link href={ROUTES.PUBLIC.TERMS}>Terms</Link>
    <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy</Link>
    <a href="mailto:hello@rejectly.pro">hello@rejectly.pro</a>
  </span>
);
