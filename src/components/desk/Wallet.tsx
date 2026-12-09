"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Shell } from "./Shell";
import { Grade } from "./Paper";
import { Pill, useDesk, type Stack } from "./Desk";
import { jobLabel } from "./jobData";

/* Jobs is a wallet. Each job is a black pass; they lie stacked, the one closest to done on
   top and open. Its line reads Matched → Tailored → Ready: what's done is solid, the next
   step is dashed and breathes. One sentence says what to do; the pill does it. */

/** 0 = kept, waiting for a resume; 1 = matched; 2 = tailored; 3 = ready. */
type Step = 0 | 1 | 2 | 3;

interface Item {
  id: string;
  company: string;
  role: string;
  step: Step;
  grade: number | null;
  /** The job page; a kept posting opens where the resume is added. */
  href: string;
}

const fromStack = (s: Stack): Item => ({
  id: s.id,
  company: s.company,
  role: s.role,
  step: s.letter ? 3 : s.cv ? 2 : 1,
  grade: s.tailored ?? s.fit,
  href: `/jobs/${s.id}`,
});
const nameOf = (s: Item) => s.company || s.role || "This job";
/** One step from done first, then the ones that need tailoring, then the ready ones. */
const RANK: Record<Step, number> = { 0: 0, 2: 1, 1: 2, 3: 3 };
const CIRCLE = "M58 8 C 30 2, 6 14, 6 38 C 6 60, 34 70, 56 66 C 80 62, 90 44, 84 26 C 79 12, 62 4, 44 6";

const TRACK = [
  ["Matched", "Their asks, marked"],
  ["Tailored", "Your resume, their words"],
  ["Ready", "Resume and letter"],
] as const;

const TICK = (
  <svg viewBox="0 0 24 20" aria-hidden="true">
    <path d="M2 11 C 4 12.5, 6 15, 8.5 18 C 12 11, 16 6, 22.5 2" />
  </svg>
);

function headline(s: Item): string {
  const n = nameOf(s);
  return s.step === 0 ? `${n} is waiting for your resume.` : s.step === 2 ? `${n} is one letter away.` : s.step === 1 ? `${n} needs a tailored resume.` : `${n} is ready to send.`;
}

const NEXT: Record<Step, string> = { 0: "Add your resume next", 1: "Tailor it next", 2: "Write the letter next", 3: "Ready" };

function Next({ s }: { s: Item }) {
  const n = nameOf(s);
  const step = s.step;
  const href = step === 0 ? s.href : `${s.href}?p=${step === 1 ? "resume" : "letter"}`;
  return (
    <div className="dk-pane">
      <span className="dk-tx">
        {step === 0 ? (
          <>
            <b>Now add your resume.</b>
            <small className="dk-hideP">We&rsquo;ll mark {n}&rsquo;s asks with it. PDF or Word. Free.</small>
          </>
        ) : step === 1 ? (
          <>
            <b>Tailor your resume to {n}&rsquo;s words.</b>
            <small className="dk-hideP">Rewords what&rsquo;s true. Never adds what isn&rsquo;t.</small>
          </>
        ) : step === 2 ? (
          <>
            <b>Write the letter for {n}.</b>
            <small className="dk-hideP">Free with the tailored resume.</small>
          </>
        ) : (
          <>
            <b>Resume and letter for {n}.</b>
            <small className="dk-hideP">Ready to send.</small>
          </>
        )}
      </span>
      <Link className="dk-btn" href={href}>
        {step === 0 ? (
          "Add your resume"
        ) : step === 1 ? (
          <>
            Tailor it <small>1 credit</small>
          </>
        ) : step === 2 ? (
          "Write the letter"
        ) : (
          "Open"
        )}
      </Link>
    </div>
  );
}

export function Wallet() {
  const router = useRouter();
  const { user } = useAuth();
  const { loading, resume, stacks } = useDesk(true);
  // Postings pasted before there was a resume: kept, waiting for it.
  const [kept, setKept] = useState<Item[]>([]);
  useEffect(() => {
    if (loading || resume || !user) return;
    createClient()
      .from("documents")
      .select("id, title")
      .eq("user_id", user.id)
      .eq("type", "job")
      .order("created_at", { ascending: false })
      .limit(20)
      .then(({ data }) => setKept((data || []).map((d) => ({ ...jobLabel(null, d.title || ""), id: d.id, step: 0 as Step, grade: null, href: `/jobs/posting/${d.id}` }))));
  }, [loading, resume, user]);
  const sorted = useMemo(() => [...kept, ...stacks.map(fromStack)].sort((a, b) => RANK[a.step] - RANK[b.step]), [stacks, kept]);
  const [frontId, setFrontId] = useState<string | null>(null);
  const front = sorted.find((s) => s.id === frontId) || sorted[0] || null;
  const order = front ? [front, ...sorted.filter((s) => s !== front)] : [];

  // The chosen pass slides to the top; the others slide down to make room.
  const refs = useRef(new Map<string, HTMLElement>());
  const before = useRef(new Map<string, number>());
  const choose = (id: string) => {
    refs.current.forEach((el, k) => before.current.set(k, el.getBoundingClientRect().top));
    setFrontId(id);
  };
  useLayoutEffect(() => {
    if (!before.current.size) return;
    refs.current.forEach((el, k) => {
      const was = before.current.get(k);
      if (was === undefined) return;
      const d = was - el.getBoundingClientRect().top;
      if (d) el.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
    before.current.clear();
  }, [front?.id]);

  const paste = () => window.dispatchEvent(new Event("rj:paste"));

  return (
    <Shell current="jobs" pill={loading ? null : <Pill resume={resume} jobFirst idle={front ? <Next s={front} /> : undefined} />}>
      <div className="dk-wallet">
        {loading ? null : !front ? (
          <section className="dk-wl-first">
            <div className="dk-band dk-big dk-dashed">
              <b>Your first job goes here</b>
              <i>Company · role</i>
            </div>
            <p>
              <b>Copy a whole posting, then press ⌘V anywhere.</b> We set out what they ask for and mark the words your resume already has. Free.
            </p>
          </section>
        ) : (
          <>
            <header className="dk-wl-hd">
              <h1>{headline(front)}</h1>
              <p>
                {sorted.length} job{sorted.length === 1 ? "" : "s"}
                {sorted.length > 1 ? ", the closest to done on top" : ""}.{" "}
                {(resume || !sorted.some((s) => s.step === 0)) && (
                  <>
                    <button type="button" onClick={paste}>
                      Paste a posting
                    </button>{" "}
                    <kbd className="dk-kbd">⌘V</kbd>
                  </>
                )}
              </p>
            </header>
            <ol className="dk-cardes">
              {order.map((s) => {
                const step = s.step;
                const isFront = s === front;
                return (
                  <li
                    key={s.id}
                    ref={(el) => {
                      if (el) refs.current.set(s.id, el);
                      else refs.current.delete(s.id);
                    }}
                  >
                    <button
                      type="button"
                      className={`dk-card ${isFront ? "dk-front" : ""} ${step === 3 ? "dk-done" : ""}`}
                      aria-expanded={isFront}
                      onClick={() => (isFront ? router.push(s.href) : choose(s.id))}
                    >
                      {isFront && <span className="dk-open">Open ›</span>}
                      <span className="dk-card-top">
                        <span className="dk-card-nm">
                          <b>{nameOf(s)}</b>
                          {s.company && s.role && <i>{s.role}</i>}
                        </span>
                        {!isFront && (
                          <span className="dk-card-st">
                            {step === 3 ? (
                              <>
                                {TICK}
                                <span>Ready</span>
                              </>
                            ) : (
                              <span>{NEXT[step]}</span>
                            )}
                          </span>
                        )}
                        {s.grade === null ? (
                          <span className={`dk-grade dk-empty ${isFront ? "dk-sm" : "dk-xs"}`} aria-hidden="true">
                            <svg viewBox="0 0 92 74">
                              <path d={CIRCLE} />
                            </svg>
                          </span>
                        ) : (
                          <Grade value={s.grade} size={isFront ? "sm" : "xs"} key={`${s.id}-${isFront}`} />
                        )}
                      </span>
                      {isFront && (
                        <span className="dk-track">
                          {TRACK.map(([label, sub], i) => (
                            <span key={label} className={i < step ? "dk-did" : i === step ? "dk-next" : ""}>
                              {label}
                              <small>{sub}</small>
                            </span>
                          ))}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </Shell>
  );
}
