"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/contexts/CreditsContext";
import { signOut } from "@/lib/auth";
import { ROUTES } from "@/lib/constants";
import { PaperFonts } from "@/components/paper/PaperFix.styles";
import { DeskRoot } from "./Desk.styles";

/* No sidebar: a short index of what's on the desk. Billing and settings live under you. */
const INDEX = [
  { key: "desk", label: "Desk", href: ROUTES.APP.DASHBOARD },
  { key: "resumes", label: "Resumes", href: ROUTES.APP.CV },
  { key: "jobs", label: "Jobs", href: ROUTES.APP.JOBS },
  { key: "letters", label: "Letters", href: ROUTES.APP.COVER_LETTERS },
] as const;

export type IndexKey = (typeof INDEX)[number]["key"];

export function Shell({
  current,
  title,
  narrow,
  className = "",
  children,
  pill,
  back,
}: {
  className?: string;
  /** A page inside a section: a glass "‹ Jobs" in place of the wordmark, on every screen. */
  back?: { href: string; label: string };
  current: IndexKey | null;
  /** On a phone, a page inside a section shows "‹ Desk" and its title instead of the index. */
  title?: string;
  narrow?: boolean;
  children: ReactNode;
  pill?: ReactNode;
}) {
  const { user } = useAuth();
  const { credits } = useCredits();
  const [menu, setMenu] = useState(false);
  const meRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !meRef.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const name: string = user?.user_metadata?.name || "";
  const initial = (name || user?.email || "·").trim()[0]?.toUpperCase();

  return (
    <DeskRoot className={`${narrow ? "dk-narrow" : ""} ${className}`}>
      <PaperFonts />
      <header className={`dk-bar ${title ? "dk-job" : ""}`}>
        {back ? (
          <Link className="dk-backbtn" href={back.href}>
            <svg viewBox="0 0 10 16" aria-hidden="true">
              <path d="M8 2 2 8l6 6" />
            </svg>
            {back.label}
          </Link>
        ) : (
          <Link className="dk-mark" href={ROUTES.APP.DASHBOARD}>
            Rejectly<i aria-hidden="true" />
          </Link>
        )}
        {title && !back && (
          <Link className="dk-back" href={ROUTES.APP.DASHBOARD}>
            ‹ Desk
          </Link>
        )}
        <nav className="dk-index" aria-label="Your desk">
          {INDEX.map((i) => (
            <Link key={i.key} href={i.href} aria-current={i.key === current ? "page" : undefined}>
              {i.label}
            </Link>
          ))}
        </nav>
        {title && <span className="dk-ttl">{title}</span>}
        <span className="dk-me" ref={meRef}>
          <Link className="dk-cr" href={ROUTES.APP.ACCOUNT}>
            {credits.hasSubscription ? (
              <b>Pro</b>
            ) : (
              <>
                <b>{credits.credits}</b> credit{credits.credits === 1 ? "" : "s"}
              </>
            )}
          </Link>
          <button type="button" className="dk-av" aria-haspopup="menu" aria-expanded={menu} aria-label="Your account" onClick={() => setMenu((v) => !v)}>
            {initial}
          </button>
          {menu && (
            <div className="dk-menu" role="menu">
              <div className="dk-who">
                {user?.user_metadata?.name && <b>{user.user_metadata.name}</b>}
                {user?.email}
              </div>
              <Link role="menuitem" href={ROUTES.APP.ACCOUNT} onClick={() => setMenu(false)}>
                Account and credits <span>{credits.hasSubscription ? "Pro" : credits.credits}</span>
              </Link>
              <hr />
              <button role="menuitem" type="button" onClick={() => signOut()}>
                Sign out
              </button>
            </div>
          )}
        </span>
      </header>
      <main className="dk-desk" id="dk-desk">
        {children}
      </main>
      {pill}
    </DeskRoot>
  );
}
