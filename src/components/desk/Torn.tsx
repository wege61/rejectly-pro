"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { DeskRoot } from "./Desk.styles";
import { PaperFonts } from "@/components/paper/PaperFix.styles";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";

/*
 * The two pages nobody asks for, on the same desk as the rest. 404: we read the address the way we
 * read resumes, and the red pen circles the part that isn't there. Error: a torn page, and the
 * blame is ours. Neither says "our team has been notified": errors only go to the console today.
 */

function Frame({ pill, children }: { pill: ReactNode; children: ReactNode }) {
  const { user } = useAuth();
  return (
    <DeskRoot className="dk-lost">
      <PaperFonts />
      <header className="dk-bar">
        <Link className="dk-mark" href={user ? ROUTES.APP.DASHBOARD : ROUTES.PUBLIC.HOME}>
          Rejectly<i aria-hidden="true" />
        </Link>
        <span />
        <span className="dk-me">
          <Link className="dk-cr" href={user ? ROUTES.APP.DASHBOARD : ROUTES.PUBLIC.HOME}>
            {user ? "Your desk" : "Home"}
          </Link>
        </span>
      </header>
      <main className="dk-desk" id="dk-desk">
        <div className="dk-lostw">{children}</div>
      </main>
      <div className="dk-pill">
        <div className="dk-pane">{pill}</div>
      </div>
    </DeskRoot>
  );
}

/* Where a lost visitor most likely meant to go. */
const PUBLIC = ["ats-check", "cv-builder", "pricing", "how-it-works", "blog", "faq", "about", "contact", "resume"];
const APP = ["dashboard", "jobs", "cv", "cover-letters", "account"];

function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function suggest(path: string, signedIn: boolean) {
  const first = path.split("/").filter(Boolean)[0]?.toLowerCase() || "";
  const pool = signedIn ? [...APP, ...PUBLIC] : PUBLIC;
  const near = pool
    .map((r) => ({ r, d: first === r ? -1 : distance(first, r) }))
    .filter((x) => x.d <= Math.max(2, Math.floor(x.r.length / 3)))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.r);
  const home = signedIn ? "dashboard" : "";
  return [...new Set([...near, home])].slice(0, 2);
}

export function NotFoundPage() {
  const pathname = usePathname() || "/";
  const { user } = useAuth();
  const [host, setHost] = useState("rejectly.pro");
  useEffect(() => setHost(window.location.host.replace(/^www\./, "")), []);
  const parts = pathname.split("/").filter(Boolean);
  const bad = parts.pop() || "";
  const good = parts.length ? `/${parts.join("/")}/` : "/";
  const ideas = suggest(pathname, !!user);

  return (
    <Frame
      pill={
        <>
          <span className="dk-tx">
            <b>{user ? "Back to where you were." : "Nothing lost."}</b>
            <small className="dk-hideP">{user ? "Your resume and jobs are on your desk." : "The free scan doesn't need an account."}</small>
          </span>
          <Link className="dk-btn" href={user ? ROUTES.APP.DASHBOARD : ROUTES.PUBLIC.HOME}>
            {user ? "Open the desk" : "Go home"}
          </Link>
        </>
      }
    >
      <div className="dk-lostt">
        <h1>No page here.</h1>
        <p>
          We read the address the way we read resumes.{user && <b> Your resume and jobs are fine.</b>}
        </p>
      </div>
      <article className="dk-lostp dk-nf">
        <span className="dk-lab4">You asked for</span>
        <div className="dk-addr">
          {host}
          {good}
          <span className="dk-bad4">{bad || "…"}</span>
        </div>
        <div className="dk-pn4">
          <b>Nothing by this name.</b>
          An old link, or a page that moved.
        </div>
        <span className="dk-lab4 dk-lab4b">Did you mean</span>
        {ideas.map((r) => (
          <Link key={r || "home"} className="dk-sug" href={`/${r}`}>
            {r ? (
              <>
                {host}/<u>{r}</u>
              </>
            ) : (
              <u>{host}</u>
            )}
          </Link>
        ))}
      </article>
    </Frame>
  );
}

export function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);
  return (
    <Frame
      pill={
        <>
          <span className="dk-tx">
            <b className="dk-hideP">Something broke on our side.</b>
          </span>
          <Link className="dk-btn dk-two" href="/contact?topic=bug">
            Write to us
          </Link>
          <button type="button" className="dk-btn" onClick={reset}>
            Try again
          </button>
        </>
      }
    >
      <div className="dk-lostt">
        <h1>That page tore.</h1>
        <p>
          It&apos;s on us, not you. <b>Nothing you saved is lost.</b> Try again; if it keeps tearing, tell us what you clicked.
        </p>
        {error.digest && <p className="dk-digest">Code {error.digest}</p>}
      </div>
      <div className="dk-tornw" aria-hidden="true">
        <article className="dk-lostp dk-torn">
          <i className="dk-ln2" style={{ width: "42%", height: 16, background: "rgba(13,14,16,.16)" }} />
          <i className="dk-ln2" style={{ width: "70%" }} />
          <i className="dk-ln2 dk-rule" />
          <i className="dk-ln2" style={{ width: "30%", marginTop: 22 }} />
          <i className="dk-ln2" />
          <i className="dk-ln2" style={{ width: "88%" }} />
          <i className="dk-ln2" style={{ width: "60%" }} />
        </article>
        <div className="dk-scrap">
          <i className="dk-ln2" style={{ width: "70%" }} />
          <i className="dk-ln2" style={{ width: "45%" }} />
        </div>
      </div>
    </Frame>
  );
}
