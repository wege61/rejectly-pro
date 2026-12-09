"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { setPendingFile } from "@/lib/scan/pending";
import { PaperFonts } from "@/components/paper/PaperFix.styles";
import { RESUME_GUIDES } from "@/lib/roleLinks";
import { PublicRoot } from "./Public.styles";

const INDEX = [
  { key: "how", label: "How it works", href: ROUTES.PUBLIC.HOW_IT_WORKS },
  { key: "pricing", label: "Pricing", href: ROUTES.PUBLIC.PRICING },
  { key: "guides", label: "Guides", href: ROUTES.PUBLIC.BLOG },
  { key: "about", label: "About", href: ROUTES.PUBLIC.ABOUT },
] as const;

export type PublicKey = (typeof INDEX)[number]["key"] | "home";

/** The hand-drawn circle the grade sits in. */
export const CIRCLE = "M58 8 C 30 2, 6 14, 6 38 C 6 60, 34 70, 56 66 C 80 62, 90 44, 84 26 C 79 12, 62 4, 44 6";

export function Grade({ value, pass = 80 }: { value: number; pass?: number }) {
  return (
    <span className="pgr" aria-hidden="true">
      <span className={`gr ${value >= pass ? "ok" : ""}`}>
        <svg viewBox="0 0 92 74">
          <path pathLength={1} d={CIRCLE} />
        </svg>
        <b>{value}</b>
      </span>
    </span>
  );
}

/**
 * Pick or drop a resume anywhere on a public page: the file goes to /ats-check, which scans it.
 * Returns the hidden input to render, `pick()` for buttons, and drop handlers for the root.
 */
export function useScanFile() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const send = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      setPendingFile(file);
      router.push(ROUTES.PUBLIC.ATS_CHECK);
    },
    [router]
  );

  const pick = useCallback(() => input.current?.click(), []);

  const field = (
    <input
      ref={input}
      type="file"
      accept=".pdf,.docx,.doc"
      hidden
      aria-hidden="true"
      tabIndex={-1}
      onChange={(e) => send(e.target.files?.[0])}
    />
  );

  const drop = {
    onDragOver: (e: DragEvent) => {
      if (!e.dataTransfer?.types?.includes("Files")) return;
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: (e: DragEvent) => {
      if (e.relatedTarget === null) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      if (!e.dataTransfer?.files?.length) return;
      e.preventDefault();
      setDragging(false);
      send(e.dataTransfer.files[0]);
    },
  };

  return { pick, field, drop, dragging };
}

export function PublicShell({
  current,
  pill,
  children,
  onDrop,
}: {
  current: PublicKey;
  pill?: ReactNode;
  children: ReactNode;
  onDrop?: ReturnType<typeof useScanFile>["drop"];
}) {
  const { user, loading } = useAuth();
  const [menu, setMenu] = useState(false);
  const [edge, setEdge] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sync = () => setEdge(window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !menuBtn.current?.contains(e.target as Node)) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      menuBtn.current?.focus();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const signedIn = !loading && !!user;

  return (
    <PublicRoot {...onDrop}>
      <PaperFonts />
      <div className={`pb-edge ${edge ? "on" : ""}`} aria-hidden="true" />
      <header className="pb-bar">
        <Link className="pb-mark" href={ROUTES.PUBLIC.HOME} aria-label="Rejectly home">
          Rejectly<i aria-hidden="true" />
        </Link>
        <nav className="pb-index glass" aria-label="Main">
          {INDEX.map((l) => (
            <Link key={l.key} href={l.href} aria-current={current === l.key ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="pb-rt">
          <button
            ref={menuBtn}
            type="button"
            className="pb-menu glass"
            aria-expanded={menu}
            aria-controls="pb-menu"
            onClick={() => setMenu((m) => !m)}
          >
            Menu
          </button>
          {signedIn ? (
            <Link className="pb-cta" href={ROUTES.APP.DASHBOARD}>
              Your desk
            </Link>
          ) : (
            <>
              <Link className="pb-login" href={ROUTES.AUTH.LOGIN}>
                Log in
              </Link>
              <Link className="pb-cta" href={ROUTES.PUBLIC.ATS_CHECK}>
                Scan free
              </Link>
            </>
          )}
        </span>
      </header>
      {menu && (
        <div id="pb-menu" ref={menuRef} className="pb-sheet glass">
          {INDEX.map((l) => (
            <Link key={l.key} href={l.href} aria-current={current === l.key ? "page" : undefined} onClick={() => setMenu(false)}>
              {l.label}
            </Link>
          ))}
          {!signedIn && (
            <Link href={ROUTES.AUTH.LOGIN} onClick={() => setMenu(false)}>
              Log in
            </Link>
          )}
        </div>
      )}
      {children}
      {pill && <div className="pb-pill glass">{pill}</div>}
    </PublicRoot>
  );
}

export function PublicFoot() {
  return (
    <footer className="pb-foot">
      <div className="pb-links">
        <b>
          Rejectly<i className="pb-dot" aria-hidden="true" />
        </b>
        <Link href={ROUTES.PUBLIC.ATS_CHECK}>ATS checker</Link>
        <Link href={ROUTES.PUBLIC.HOW_IT_WORKS}>How it works</Link>
        <Link href={ROUTES.PUBLIC.PRICING}>Pricing</Link>
        <Link href={ROUTES.PUBLIC.CV_BUILDER}>Resume builder</Link>
        <Link href={ROUTES.PUBLIC.BLOG}>Guides</Link>
        <Link href={ROUTES.PUBLIC.FAQ}>FAQ</Link>
        <Link href={ROUTES.PUBLIC.ABOUT}>About</Link>
        <Link href={ROUTES.PUBLIC.CONTACT}>Contact</Link>
        <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy</Link>
        <Link href={ROUTES.PUBLIC.TERMS}>Terms</Link>
        <span>© {new Date().getFullYear()} Bulbul Labs LLC</span>
      </div>
      <nav className="pb-roles" aria-label="Resume guides by role">
        <span>Resumes by role:</span>
        {RESUME_GUIDES.map((r) => (
          <Link key={r.slug} href={`/resume/${r.slug}`}>
            {r.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
