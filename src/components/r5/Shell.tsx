"use client";

import Link from "next/link";
import { Kalam } from "next/font/google";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { RESUME_GUIDES } from "@/lib/roleLinks";
import { setPendingFile } from "@/lib/scan/pending";
import { Kit } from "./kit";
import { R5Root } from "./R5.styles";

const kalam = Kalam({ weight: ["400", "700"], subsets: ["latin"], display: "swap", variable: "--font-kalam" });

const INDEX = [
  { key: "how", label: "How it works", href: ROUTES.PUBLIC.HOW_IT_WORKS },
  { key: "pricing", label: "Pricing", href: ROUTES.PUBLIC.PRICING },
  { key: "guides", label: "Guides", href: ROUTES.PUBLIC.BLOG },
  { key: "about", label: "About", href: ROUTES.PUBLIC.ABOUT },
] as const;

export type PageKey = (typeof INDEX)[number]["key"] | "home" | "";

/**
 * Runs a page's motion: `setup` gets a fresh Kit and the page root once the page is on screen,
 * registers its scenes and marks, and may return a cleanup. The Kit stops on unmount.
 */
export function useKit(setup: (k: Kit, root: HTMLElement) => void | (() => void), deps: unknown[] = []) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const k = new Kit(root);
    const done = setup(k, root);
    k.start();
    return () => {
      k.stop();
      if (typeof done === "function") done();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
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
    <input ref={input} type="file" accept=".pdf,.docx,.doc" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => send(e.target.files?.[0])} />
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

/** The pill's text: swapped in with a small rise each time `k` changes. */
export function PillText({ k, b, s }: { k: string; b: ReactNode; s?: ReactNode }) {
  return (
    <span className="tx swap" key={k}>
      <b>{b}</b>
      {s && <small>{s}</small>}
    </span>
  );
}

export function Shell({
  current,
  pill,
  children,
  rootRef,
  drop,
  bar = "normal",
  aux,
  className,
}: {
  current: PageKey;
  pill?: ReactNode;
  children: ReactNode;
  rootRef?: React.Ref<HTMLDivElement>;
  drop?: ReturnType<typeof useScanFile>["drop"];
  /** clear: no fade under the bar (the homepage). bare: only the mark and `aux` (sign in). */
  bar?: "normal" | "clear" | "bare";
  aux?: ReactNode;
  className?: string;
}) {
  const { user, loading } = useAuth();
  const [menu, setMenu] = useState(false);
  const barRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const signedIn = !loading && !!user;

  // the bar turns light over a black band, and fades the page under it once scrolled
  // (checked every frame: pages move their bands as they scroll)
  useEffect(() => {
    let raf = 0, dark = false, scrolled = false;
    const sync = () => {
      const b = barRef.current;
      if (b) {
        let d = false;
        document.querySelectorAll(".ink").forEach((s) => {
          const r = s.getBoundingClientRect();
          if (r.top < 32 && r.bottom > 32) d = true;
        });
        const sc = window.scrollY > 40;
        if (d !== dark) b.classList.toggle("dark", (dark = d));
        if (sc !== scrolled) b.classList.toggle("scrolled", (scrolled = sc));
      }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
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

  return (
    <R5Root ref={rootRef} className={`${kalam.variable} ${className || ""}`} {...drop}>
      <header ref={barRef} className={`bar ${bar === "normal" ? "" : bar === "clear" ? "clear" : "bare clear"}`}>
        <Link className="mark" href={ROUTES.PUBLIC.HOME} aria-label="Rejectly home">
          Rejectly<i aria-hidden="true" />
        </Link>
        <nav className="index glass" aria-label="Main">
          {INDEX.map((l) => (
            <Link key={l.key} href={l.href} aria-current={current === l.key ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <span className="rt">
          {bar === "bare" ? (
            aux
          ) : (
            <>
              <button ref={menuBtn} type="button" className="menu" aria-expanded={menu} aria-controls="r5-menu" onClick={() => setMenu((m) => !m)}>
                Menu
              </button>
              {signedIn ? (
                <Link className="cta" href={ROUTES.APP.DASHBOARD}>
                  Your desk
                </Link>
              ) : (
                <>
                  <Link className="login" href={ROUTES.AUTH.LOGIN}>
                    Log in
                  </Link>
                  <Link className="cta" href={ROUTES.PUBLIC.ATS_CHECK}>
                    Scan free
                  </Link>
                </>
              )}
            </>
          )}
        </span>
      </header>
      {menu && (
        <div id="r5-menu" ref={menuRef} className="sheetm glass">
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
      {pill && (
        <div className="pill glass" id="pill">
          {pill}
        </div>
      )}
    </R5Root>
  );
}

/** The foot: one line of links, and the resume guides by role. */
export function Foot({ style }: { style?: React.CSSProperties }) {
  return (
    <footer className="foot" style={style}>
      <b>Rejectly</b>
      <Link href={ROUTES.PUBLIC.ATS_CHECK}>ATS scan</Link>
      <Link href={ROUTES.PUBLIC.HOW_IT_WORKS}>How it works</Link>
      <Link href={ROUTES.PUBLIC.PRICING}>Pricing</Link>
      <Link href={ROUTES.PUBLIC.CV_BUILDER}>Resume builder</Link>
      <Link href={ROUTES.PUBLIC.BLOG}>Guides</Link>
      <Link href={ROUTES.PUBLIC.FAQ}>Questions</Link>
      <Link href={ROUTES.PUBLIC.ABOUT}>About</Link>
      <Link href={ROUTES.PUBLIC.CONTACT}>Contact</Link>
      <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy</Link>
      <Link href={ROUTES.PUBLIC.TERMS}>Terms</Link>
      <span>© {new Date().getFullYear()} Bulbul Labs LLC</span>
      <nav className="roles" aria-label="Resume examples by role">
        <span>Resume examples:</span>
        {RESUME_GUIDES.map((r) => (
          <Link key={r.slug} href={`/resume/${r.slug}`}>
            {r.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
