"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { PublicFoot, PublicShell, useScanFile } from "@/components/public/Public";
import { HomeRoot, WIDE } from "./Home.styles";
import { LetterSheet, NowSheet, PriceReceipt, WasSheet, XraySheet, type Note, type SheetOpts } from "./sheets";

type Action = "file" | "job";

interface Chapter {
  key: string;
  kicker?: string;
  title: ReactNode;
  copy: ReactNode;
  fine?: ReactNode;
  sheet: (xr: boolean, o: SheetOpts) => ReactNode;
  notes: (xr: boolean) => Note[];
  pill: { b: string; s: string; btn: string; act: Action };
}

const CHAPTERS: Chapter[] = [
  {
    key: "hero",
    title: (
      <>
        See your resume the way an ATS <em className="hl">reads</em> it.
      </>
    ),
    copy: "Drop it on the page. We run the 19 checks applicant tracking systems trip on, and show you each one on your own lines.",
    fine: (
      <>
        <b>Free</b> · no account · same result every time
      </>
    ),
    sheet: (xr, o) => (xr ? <XraySheet {...o} /> : <WasSheet {...o} />),
    notes: (xr) =>
      xr
        ? [
            { to: "x-ph", b: "Your phone number, inside your job history", s: "Some ATS read straight across both columns.", kind: "pen" },
            { to: "x-sk", b: "Your skills, mixed into a bullet", s: "The table is read cell by cell.", kind: "pen" },
          ]
        : [],
    pill: { b: "Drop your resume here.", s: "PDF or Word. Free, no account.", btn: "Choose a file", act: "file" },
  },
  {
    key: "scan",
    kicker: "01 · The scan",
    title: (
      <>
        Red pen where it <em className="red">trips.</em>
      </>
    ),
    copy: (
      <>
        Each note sits on the line that caused it. <b>Code, not AI:</b> scan the same file twice, get the same 19 answers.
      </>
    ),
    sheet: (_, o) => <WasSheet red {...o} />,
    notes: () => [
      { to: "w-side", b: "Contact details in a side column", kind: "pen" },
      { to: "w-exp", b: "No dates on any job", kind: "pen" },
      { to: "w-resp", b: "“Responsible for data entry”", s: "Says what you were given, not what you did.", kind: "pen" },
      { to: "w-sk", b: "Skills in a table", kind: "pen" },
      { to: "w-edu", b: "“In progress”, no date", kind: "pen" },
    ],
    pill: { b: "54. Five things to fix.", s: "Yours might have none. The scan is free.", btn: "Scan mine", act: "file" },
  },
  {
    key: "job",
    kicker: "02 · The job",
    title: (
      <>
        Paste a job. Every ask finds its <em className="hl">line.</em>
      </>
    ),
    copy: (
      <>
        The asks are quoted from the posting, the answers from your resume. <b>If nothing on your resume answers one, we say so.</b>
      </>
    ),
    sheet: (_, o) => <NowSheet mode="job" {...o} />,
    notes: () => [
      { to: "j-tab", b: "Own weekly dashboards in Tableau", kind: "y" },
      { to: "j-crm", b: "Keep CRM data accurate", kind: "y" },
      { to: "j-sql", b: "Write SQL against the claims warehouse", kind: "y" },
      { to: "j-ed", b: "A degree in Economics or similar", kind: "y" },
      { to: "", b: "Looker", s: "Nothing on your resume says this. Shown as a gap.", kind: "miss" },
    ],
    pill: { b: "78 for Brightline.", s: "Matching is free. Paste as many jobs as you like.", btn: "Paste a job", act: "job" },
  },
  {
    key: "fix",
    kicker: "03 · The fix",
    title: (
      <>
        Fixed on the page. <em className="hl">Nothing</em> invented.
      </>
    ),
    copy: (
      <>
        One credit rewrites it as one clean column in the job&apos;s own words. <b>Every number is one you gave us.</b> The red notes are
        crossed out where they were.
      </>
    ),
    sheet: (_, o) => <NowSheet mode="fixed" {...o} />,
    notes: () => [
      { to: "r-sum", b: "Summary written from your bullets", kind: "done" },
      { to: "r-date", b: "Dates on every job", kind: "done" },
      { to: "r-crm", b: "“Responsible for” → what you did", kind: "done" },
      { to: "r-edu", b: "Graduation date added", kind: "done" },
      { to: "r-sk", b: "Skills on one plain line", kind: "done" },
    ],
    pill: { b: "93. Ready to send.", s: "1 credit, $2. Credits never expire.", btn: "Fix mine", act: "file" },
  },
  {
    key: "letter",
    kicker: "04 · The letter",
    title: (
      <>
        Every line from your <em className="hl">resume.</em>
      </>
    ),
    copy: "Tap a yellow phrase and the page opens on the resume line it came from. What you haven’t done is named as a gap, not claimed.",
    sheet: (_, o) => <LetterSheet {...o} />,
    notes: () => [{ to: "l-1", b: "Tap any yellow line", s: "The page opens on its source.", kind: "y" }],
    pill: { b: "Letters are free.", s: "Written for each job you match.", btn: "Start free", act: "file" },
  },
  {
    key: "price",
    kicker: "05 · The price",
    title: (
      <>
        Pay for the jobs you <em className="hl">apply</em> to.
      </>
    ),
    copy: (
      <>
        Looking is free. You pay when you fix or tailor a resume to send. <b>No subscription needed.</b>
      </>
    ),
    sheet: () => <PriceReceipt />,
    notes: () => [],
    pill: { b: "Start with the free scan.", s: "No card, no account.", btn: "Scan free", act: "file" },
  },
];

const AFTER = { b: "Your turn.", s: "19 checks, free, no account.", btn: "Drop your resume", act: "file" as Action };
const DRAGGING = { b: "Drop it anywhere.", s: "We’ll scan it straight away." };

interface Thread {
  d: string;
  cx: number;
  cy: number;
  y: boolean;
}

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return wide;
}

export function Home() {
  const { user } = useAuth();
  const scan = useScanFile();
  const wide = useWide();
  const [ch, setCh] = useState(0);
  const [past, setPast] = useState(false);
  const [xr, setXr] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [placed, setPlaced] = useState(false);
  const touched = useRef(false);
  const story = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const notes = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLDivElement>(null);

  const c = CHAPTERS[ch];

  // Which chapter is on screen.
  useEffect(() => {
    const sync = () => {
      const vh = window.innerHeight;
      if (wide && story.current) {
        const top = -story.current.getBoundingClientRect().top;
        setCh(Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor((top + vh * 0.35) / vh))));
        setPast(top > (CHAPTERS.length - 1) * vh + vh * 0.6);
        return;
      }
      const secs = story.current?.querySelectorAll<HTMLElement>(".hm-ci");
      let i = 0;
      secs?.forEach((s, n) => {
        if (s.getBoundingClientRect().top < vh * 0.55) i = n;
      });
      setCh(i);
      setPast(!!after.current && after.current.getBoundingClientRect().top < vh * 0.7);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [wide]);

  // The opening turns itself over once, to what an ATS reads, unless the visitor got there first.
  useEffect(() => {
    if (!wide) return;
    const t = setTimeout(() => {
      if (!touched.current && window.scrollY < 10) setXr(true);
    }, 1600);
    return () => clearTimeout(t);
  }, [wide]);

  // Margin notes: each as close to its line as the notes above it allow, then a thread to the line.
  const layout = useCallback(() => {
    const st = stage.current;
    const box = notes.current;
    if (!st || !box) return;
    const sb = st.getBoundingClientRect();
    const top0 = box.getBoundingClientRect().top - sb.top;
    const items = Array.from(box.children as HTMLCollectionOf<HTMLElement>).map((el) => {
      const to = el.dataset.to;
      const target = to ? st.querySelector<HTMLElement>(`.hm-sw [data-t="${to}"]`) : null;
      const r = target?.getBoundingClientRect();
      return { el, r, want: r ? r.top - sb.top - top0 - 4 : -1e5 };
    });
    items.sort((a, b) => a.want - b.want);
    let last = 0;
    for (const it of items) {
      const y = it.r ? Math.max(it.want, last) : last;
      it.el.style.top = `${y}px`;
      last = y + it.el.offsetHeight + 14;
    }
    const out: Thread[] = [];
    for (const it of items) {
      if (!it.r) continue;
      const b = it.el.querySelector("b");
      if (!b) continue;
      const range = document.createRange();
      range.selectNodeContents(b);
      const lines = range.getClientRects();
      const ll = lines[lines.length - 1];
      if (!ll) continue;
      const x1 = ll.right - sb.left + 12;
      const y1 = ll.top - sb.top + ll.height / 2;
      const x2 = it.r.left - sb.left - 8;
      const y2 = it.r.top - sb.top + Math.min(9, it.r.height / 2);
      const k = Math.max(30, (x2 - x1) * 0.5);
      out.push({ d: `M${x1} ${y1} C${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`, cx: x2, cy: y2, y: it.el.classList.contains("y") });
    }
    setThreads(out);
    setPlaced(true);
  }, []);

  // Fit the sheet between the bar and the pill: scale it down on a short screen.
  const fit = useCallback(() => {
    const sw = stage.current?.querySelector<HTMLElement>(".hm-sw");
    if (!sw) return;
    if (!window.matchMedia(WIDE).matches) {
      sw.style.transform = "";
      return;
    }
    const room = window.innerHeight - sw.getBoundingClientRect().top - 104;
    const k = Math.min(1, Math.max(0.7, room / sw.offsetHeight));
    sw.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : "";
  }, []);

  useLayoutEffect(() => {
    setPlaced(false);
    setThreads([]);
    fit();
  }, [ch, xr, wide, fit]);

  useEffect(() => {
    if (!wide) return;
    const t = setTimeout(layout, 520);
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        fit();
        layout();
      });
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [wide, ch, xr, layout, fit]);

  const flip = (to: boolean) => {
    touched.current = true;
    setXr(to);
  };

  const jobHref = user ? ROUTES.APP.JOBS : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(ROUTES.APP.JOBS)}`;
  const p = past ? AFTER : c.pill;
  const pill = scan.dragging ? (
    <div className="pb-pane">
      <span className="pb-tx pb-swap" key="drag">
        <b>{DRAGGING.b}</b>
        <small>{DRAGGING.s}</small>
      </span>
    </div>
  ) : (
    <div className="pb-pane">
      <span className="pb-tx pb-swap" key={past ? "after" : c.key} aria-live="polite">
        <b>{p.b}</b>
        <small>{p.s}</small>
      </span>
      {p.act === "job" ? (
        <Link className="pb-btn" href={jobHref}>
          {p.btn}
        </Link>
      ) : (
        <button className="pb-btn" type="button" onClick={scan.pick}>
          {p.btn}
        </button>
      )}
    </div>
  );

  return (
    <PublicShell current="home" pill={pill} onDrop={scan.drop}>
      {scan.field}
      <HomeRoot>
        <div className="hm-story" ref={story}>
          <div className="hm-stg" ref={stage}>
            <div className="hm-mg" aria-hidden="true">
              <div className="hm-swap" key={c.key}>
                {c.kicker && <span className="pb-k">{c.kicker}</span>}
                <div className={ch === 0 ? "t1" : "t2"}>{c.title}</div>
                <p className="s">{c.copy}</p>
                {c.fine && <p className="fine">{c.fine}</p>}
              </div>
              <div className={`hm-notes ${placed ? "placed" : ""}`} ref={notes} key={`${c.key}-${xr}`}>
                {c.notes(xr).map((n) => (
                  <div key={n.b} className={`n4 ${n.kind}`} data-to={n.to}>
                    <b>{n.b}</b>
                    {n.s && <small>{n.s}</small>}
                  </div>
                ))}
              </div>
            </div>
            <div className="hm-sw">
              {ch === 0 && (
                <div className="flip glass" role="group" aria-label="Resume view">
                  <button type="button" aria-pressed={!xr} onClick={() => flip(false)}>
                    What you see
                  </button>
                  <button type="button" aria-pressed={xr} onClick={() => flip(true)}>
                    What an ATS reads
                  </button>
                </div>
              )}
              <div className="hm-swap" key={`${c.key}-${xr}`} aria-hidden="true">
                {c.sheet(xr, { tag: true })}
              </div>
            </div>
            <svg className="threads pen" aria-hidden="true">
              {threads.map((t, i) => (
                <g key={`${c.key}-${i}`} className={t.y ? "yy" : ""}>
                  <path className="draw" pathLength={1} d={t.d} />
                  <circle cx={t.cx} cy={t.cy} r={2.2} />
                </g>
              ))}
            </svg>
          </div>

          {CHAPTERS.map((k, i) => (
            <section className="hm-ci" key={k.key} aria-labelledby={`hm-${k.key}`}>
              <div className="hm-mg">
                {k.kicker && <span className="pb-k">{k.kicker}</span>}
                {i === 0 ? <h1 id={`hm-${k.key}`}>{k.title}</h1> : <h2 id={`hm-${k.key}`}>{k.title}</h2>}
                <p className="s">{k.copy}</p>
                {k.fine && <p className="fine">{k.fine}</p>}
              </div>
              <div className="hm-sheet" aria-hidden={i < 5 ? "true" : undefined}>
                {k.sheet(false, { inl: k.notes(false) })}
              </div>
              {i === 0 && (
                <div className="hm-xr" aria-hidden="true">
                  <span className="hm-lab">What an ATS reads</span>
                  <XraySheet />
                  <p className="hm-cap">Your phone number ends up inside your job history: some ATS read straight across both columns.</p>
                </div>
              )}
            </section>
          ))}
        </div>

        <div className="hm-after" ref={after}>
          <div className="hm-rules">
            <div>
              <h2>No reviews. Rules instead.</h2>
              <p className="s">We don&apos;t have testimonials to show you, and we won&apos;t invent any. Here is what our rewrites are not allowed to do.</p>
            </div>
            <article className="sheet">
              <Rule t="Never inflates your role" was="Led the team's weekly reporting" now="Helped build weekly sales reports for a team of 8" />
              <Rule t="Never invents a number" was="Cut reporting time by 40%" now="Only the numbers you gave us. If you have none, we ask." />
              <Rule t="Never adds a skill you don't have" was="Looker, dbt, Snowflake" now="Looker is listed as a gap, not claimed." />
              <Rule t="Never promises you'll get past anything" was="Beat the bots. Guaranteed interviews." now="We show what an ATS reads. A person still decides." />
            </article>
          </div>
          <div className="hm-end">
            <h2>
              Your <em className="hl still">turn.</em>
            </h2>
            <p>Drop your resume. 19 checks, free, no account.</p>
          </div>
          <div className="hm-foot">
            <PublicFoot />
          </div>
        </div>
      </HomeRoot>
    </PublicShell>
  );
}

function Rule({ t, was, now }: { t: string; was: string; now: string }) {
  return (
    <div className="rule">
      <div className="t">{t}</div>
      <del>{was}</del>
      <ins>{now}</ins>
    </div>
  );
}
