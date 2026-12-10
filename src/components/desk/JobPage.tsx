"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent, type CSSProperties, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/contexts/CreditsContext";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import { INK, contactLine, cvBlocks } from "@/lib/pdf/cvLayout";
import type { GeneratedCV } from "@/types/cv";
import type { Ask, Asks } from "@/lib/match/asks";
import { FIXED_SUFFIX } from "@/lib/match/resumeText";
import { previewFor } from "@/lib/match/pending";
import { Shell } from "./Shell";
import { Band, CvDoc, Grade, PlainDoc, letterParagraphs, longDate, shortDate } from "./Paper";
import { LetterPage, useLetter, type LetterRow } from "./LetterView";
import { MatchingView } from "./MatchingView";
import { changedBlocks, cvLines, jobLabel, matchLine, plainLines, sharedWords, type DocLine, type MissingSkill } from "./jobData";

/*
 * A job: one sheet. The screen is your resume, with the job's band clipped to it.
 * In the left margin are their asks, each tied by a pencil thread to the line that answers it;
 * the asks nothing answers sit on top, in red. Tailoring rewrites the lines in place, and
 * holding the page shows the original underneath. The letter is the sheet beneath: tap its
 * edge and it comes up. Tap a yellow phrase in the letter and the page opens there, onto the
 * line of your resume it came from; where nothing backs it, the page opens onto the bare desk.
 */

type Front = "resume" | "letter";
type Letter = LetterRow;

interface Job {
  fit: number;
  pro: boolean;
  cv: GeneratedCV | null;
  tailored: number | null;
  missing: MissingSkill[] | null;
  asks: Asks | null;
  title: string;
  posting: string;
  original: string;
  letter: Letter | null;
  jobId: string;
  cvId: string;
  /** The user's resumes, newest first, to match this posting with another one. */
  resumes: { id: string; title: string; created_at: string }[];
}

const TONES = ["professional", "friendly", "formal"] as const;
const LENGTHS = ["short", "medium", "long"] as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const count = (n: number) => NUM[n] ?? String(n);
/** Where the open page's gap goes: the height of one resume line with room around it. */
const GAP = { wide: 76, narrow: 64 };
const TIP_KEY = "rj-open-tip";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

type Supabase = ReturnType<typeof createClient>;

/** Jobs already read this session, so a page opened again (a letter's tab) shows at once. */
const jobCache = new Map<string, Job>();

async function loadJob(supabase: Supabase, userId: string, id: string): Promise<Job | null> {
  const { data: r } = await supabase
    .from("reports")
    .select("id, cv_id, job_ids, fit_score, pro, generated_cv, optimized_score, asks:score_breakdown->asks, missing:score_breakdown->components->hardSkills->missingSkills")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!r) return null;
  const jobId = (r.job_ids as string[])?.[0];
  const [jobDoc, cvDoc, letter, resumes] = await Promise.all([
    supabase.from("documents").select("title, text").eq("id", jobId).maybeSingle(),
    supabase.from("documents").select("text").eq("id", r.cv_id).maybeSingle(),
    supabase.from("cover_letters").select("id, content, tone, length, created_at, sourced:structured_content->sourced").eq("report_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("documents").select("id, title, created_at").eq("user_id", userId).eq("type", "cv").order("created_at", { ascending: false }).limit(8),
  ]);
  return {
    fit: r.fit_score ?? 0,
    pro: !!r.pro,
    cv: (r.generated_cv as GeneratedCV | null) || null,
    tailored: r.generated_cv ? (r.optimized_score ?? null) : null,
    missing: (r.missing as MissingSkill[] | null) || null,
    asks: (r.asks as Asks | null) || null,
    title: jobDoc.data?.title || "",
    posting: jobDoc.data?.text || "",
    original: cvDoc.data?.text || "",
    letter: (letter.data as Letter | null) || null,
    jobId,
    cvId: r.cv_id,
    resumes: resumes.data || [],
  };
}

/** Read a job ahead of time, so its page opens with nothing to wait for. */
export function prefetchJob(userId: string, id: string) {
  if (jobCache.has(id)) return;
  loadJob(createClient(), userId, id).then((j) => j && !jobCache.has(id) && jobCache.set(id, j));
}

function useJob(id: string) {
  const { user } = useAuth();
  const [job, setJob] = useState<Job | null>(() => jobCache.get(id) ?? null);
  const [missingReport, setMissingReport] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    loadJob(createClient(), user.id, id).then((j) => {
      if (!live) return;
      if (!j) return setMissingReport(true);
      setJob(j);
    });
    return () => {
      live = false;
    };
  }, [id, user]);

  useEffect(() => {
    if (job) jobCache.set(id, job);
  }, [id, job]);

  // Postings matched before the current asks get them now, once.
  useEffect(() => {
    if (!job || job.asks?.version === 3) return;
    let live = true;
    fetch(`/api/reports/${id}/asks`)
      .then((r) => r.json())
      .then((d) => live && d.asks && setJob((j) => (j ? { ...j, asks: d.asks } : j)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id, job]);

  // A tailored resume that was never graded is graded now.
  useEffect(() => {
    if (!job?.cv || job.tailored !== null) return;
    let live = true;
    post("/api/cv/analyze-optimized", { reportId: id }).then(({ res, data }) => {
      if (live && res.ok && typeof data.fitScore === "number") setJob((j) => (j ? { ...j, tailored: Math.round(data.fitScore) } : j));
    });
    return () => {
      live = false;
    };
  }, [id, job?.cv, job?.tailored]);

  return { job, setJob, missingReport };
}

/* ---------- the asks, tied to the page that's showing ---------- */

const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

interface Tied {
  i: number;
  ask: Ask;
  /** The line of the page that answers it. */
  key: string | null;
}

/** Each ask with the line of this page that answers it. */
function tie(asks: Ask[], lines: DocLine[]): Tied[] {
  return asks.map((ask, i) => {
    if (!ask.answer) return { i, ask, key: null };
    let key = matchLine(lines, ask.answer, 0.45);
    if (!key && ask.mark) {
      const m = flat(ask.mark);
      key = lines.find((l) => l.section !== "head" && l.section !== "summary" && ` ${flat(l.text)} `.includes(` ${m} `))?.key ?? null;
    }
    return { i, ask, key };
  });
}

const missNote = (a: Ask) =>
  a.summaryOnly
    ? "Only your summary says this. A line that shows it would count."
    : a.required
      ? "Not on your resume. Tailoring won't write it in."
      : "A plus. It isn't on your resume.";

const anchor = (key: string) => `dk-t-${key.replace(".", "-")}`;

/* ---------- which resume: in the grade's glass, a menu when there is a choice ---------- */

const resumeName = (t: string) => (t || "Your resume").replace(FIXED_SUFFIX, "");

function MatchedWith({ job, id }: { job: Job; id: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const current = job.resumes.find((r) => r.id === job.cvId);
  if (!current) return null;
  const title = resumeName(current.title);
  // Once tailored, the choice is made: the line only says where it came from.
  const canSwitch = !job.cv && job.resumes.length > 1;

  const pick = async (cvId: string) => {
    if (cvId === job.cvId || busy) return setOpen(false);
    setBusy(cvId);
    setError("");
    const { res, data } = await post("/api/jobs/match", { jobId: job.jobId, cvId, replaces: id });
    if (res.ok && data.reportId) return router.replace(`/jobs/${data.reportId}`);
    setBusy("");
    setError(data.error || "We couldn't match it again. Try once more.");
  };

  return (
    <div className="dk-with">
      {job.cv ? "Tailored from" : "Matched with"}{" "}
      {canSwitch ? (
        <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {title}
        </button>
      ) : (
        <b>{title}</b>
      )}
      {open && (
        <span className="dk-pick dk-pick-in" role="menu">
          {job.resumes.map((r) => (
            <button key={r.id} type="button" role="menuitemradio" aria-checked={r.id === job.cvId} disabled={!!busy} onClick={() => pick(r.id)}>
              <span className="dk-pg" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span>
                {resumeName(r.title)}
                <small className={busy === r.id ? "dk-dots" : ""}>
                  {busy === r.id ? "Matching again" : `${r.title.endsWith(FIXED_SUFFIX) ? "Fixed" : "Added"} ${shortDate(r.created_at)}`}
                </small>
              </span>
              {r.id === job.cvId && <span className="dk-ok">✓</span>}
            </button>
          ))}
          <small className={error ? "dk-pen" : ""}>{error || "Matching again is free."}</small>
        </span>
      )}
    </div>
  );
}

const DocIcon = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true">
    <path d="M5 2.5h6l3 3v10H5z" />
    <path d="M11 2.5v3h3" />
  </svg>
);

/* ---------- the page ---------- */

interface Opened {
  m: string;
  /** Where the page parts, in page pixels. */
  y: number;
  gap: number;
  red: boolean;
  /** How far the resume beneath moves so its line sits in the gap. */
  dy: number;
  /** The resume line shown in the gap. */
  key: string | null;
  label: string;
  /** Where the margin's "From your resume" sits. */
  noteTop: number;
}

/** On Letters the job page shows only its letter, with the other letters as tabs above it. */
export interface LettersMode {
  tabs: (narrow: boolean) => ReactNode;
  /** A letter was written or changed here: its tab should say so. */
  onLetter?: (row: LetterRow) => void;
}

export function JobPage({ id, initial, letters }: { id: string; initial?: string; letters?: LettersMode }) {
  const { job, setJob, missingReport } = useJob(id);
  const { credits, refreshCredits, openNoCreditsModal } = useCredits();
  const [front, setFront] = useState<Front>(letters || initial === "letter" ? "letter" : "resume");
  const [busy, setBusy] = useState<"" | "credit" | "tailor" | "letter" | "reading">("");
  const [late, setLate] = useState(false);
  const [error, setError] = useState("");
  const [tone, setTone] = useState<(typeof TONES)[number]>("professional");
  const [length, setLength] = useState<(typeof LENGTHS)[number]>("medium");
  const [menu, setMenu] = useState(false);
  const [rewrite, setRewrite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [side, setSide] = useState(true);
  const [pz, setPz] = useState(1);
  const [hot, setHot] = useState(-1);
  const [pinned, setPinned] = useState(false);
  const [pop, setPop] = useState(false);
  const [hold, setHold] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [nudge, setNudge] = useState(0);
  const [editing, setEditing] = useState(false);
  const [tip, setTip] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [phase, setPhase] = useState<"" | "opening" | "open" | "closing">("");
  // Sent here by a match that just ran: the page it showed stays until this one is ready,
  // then the asks land and tie.
  const [seen] = useState(() => previewFor(id));
  const [arrive, setArrive] = useState(!!seen);
  const workRef = useRef<HTMLDivElement>(null);
  const margRef = useRef<HTMLElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const underRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { company, role } = jobLabel(job?.asks, job?.title || "");
  const name = company || role || "this job";
  const letterModel = useLetter(job?.letter || null);

  /* the tailored resume: its blocks and what changed */
  const paper = useMemo(() => {
    if (!job?.cv) return null;
    const blocks = cvBlocks(job.cv);
    return { blocks, changed: new Set(changedBlocks(blocks, job.original).map((c) => c.key)), lines: cvLines(blocks) };
  }, [job?.cv, job?.original]);
  const original = useMemo(() => plainLines(job?.original || ""), [job?.original]);

  /* the asks, tied to the lines of the page that's showing */
  const showingOriginal = !paper || hold;
  const tied = useMemo(() => tie(job?.asks?.asks || [], showingOriginal ? original : paper!.lines), [job?.asks, showingOriginal, original, paper]);
  const missing = tied.filter((t) => !t.ask.answer && !t.ask.unverified);
  // In page order, so the threads run level and never cross.
  const answered = useMemo(() => {
    const order = new Map((showingOriginal ? original : paper!.lines).map((l, n) => [l.key, n]));
    return tied.filter((t) => t.key).sort((a, b) => (order.get(a.key!) ?? 0) - (order.get(b.key!) ?? 0) || a.i - b.i);
  }, [tied, showingOriginal, original, paper]);
  const loose = tied.filter((t) => (t.ask.answer && !t.key) || t.ask.unverified);
  const docMarks = useMemo(() => {
    const ids = new Map<string, string>();
    const marks = new Map<string, string[]>();
    const lineOf = new Map((showingOriginal ? original : paper!.lines).map((l) => [l.key, l.text]));
    answered.forEach(({ ask, key }) => {
      ids.set(key!, anchor(key!));
      const words = [...(ask.mark ? [ask.mark] : []), ...sharedWords(ask.ask, lineOf.get(key!) || "")];
      marks.set(key!, [...(marks.get(key!) || []), ...words]);
    });
    return { ids, marks };
  }, [answered, showingOriginal, original, paper]);
  const before = useMemo(() => {
    if (!narrow) return undefined;
    const out = new Map<string, ReactNode>();
    answered.forEach(({ ask, key }) =>
      out.set(
        key!,
        <div className="dk-they" key={key}>
          {out.get(key!)}
          <span>
            They ask: <q>{ask.ask}</q>
          </span>
        </div>
      )
    );
    return out;
  }, [answered, narrow]);
  const hotKey = hot >= 0 ? tied[hot]?.key ?? null : null;

  const onLetter = letters?.onLetter;
  const letterRow = job?.letter;
  useEffect(() => {
    if (letterRow) onLetter?.(letterRow);
  }, [letterRow, onLetter]);

  const loaded = !!job;
  useEffect(() => {
    if (!loaded || !arrive) return;
    const t = setTimeout(() => setArrive(false), 2600);
    return () => clearTimeout(t);
  }, [loaded, arrive]);

  /* size: wide screens get a margin beside the page; narrow ones fold it into the page */
  useLayoutEffect(() => {
    const fit = () => {
      const desk = document.getElementById("dk-desk");
      if (!desk) return;
      const cs = getComputedStyle(desk);
      const room = desk.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const isNarrow = window.innerWidth < 1100;
      setNarrow(isNarrow);
      const beside = room >= 1330;
      setSide(beside);
      setPz(isNarrow ? 1 : Math.max(0.6, Math.min(1, (room - 330 - 64 - (beside ? 150 : 0)) / 793.7)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [job]);

  /* the margin: each answered ask level with its line, a thread from its last word to the line */
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.innerHTML = "";
    const marg = margRef.current;
    const work = workRef.current;
    if (!marg || !work || narrow || front !== "resume" || !job) return;
    const place = () => {
      const W = work.getBoundingClientRect();
      const M = marg.getBoundingClientRect();
      const head = marg.querySelector<HTMLElement>(".dk-verdict");
      let last = head ? head.offsetTop + head.offsetHeight + 30 : 0;
      let out = "";
      let k = 0;
      marg.querySelectorAll<HTMLElement>("[data-to]").forEach((el) => {
        const t = document.getElementById(el.dataset.to!);
        if (!t) return;
        const r = t.getBoundingClientRect();
        const y = Math.max(r.top - M.top - 3, last);
        el.style.top = `${y}px`;
        last = y + el.offsetHeight + 16;
        if (hold) return;
        const q = el.querySelector(".dk-q");
        if (!q) return;
        const range = document.createRange();
        range.selectNodeContents(q);
        const rs = range.getClientRects();
        const e = rs[rs.length - 1];
        if (!e) return;
        const x1 = e.right - W.left + 8;
        const y1 = e.top + e.height / 2 - W.top;
        const x2 = r.left - W.left - 10;
        const y2 = r.top + Math.min(r.height, 22) / 2 - W.top;
        const i = Number(el.dataset.i);
        const cls = hot === -1 ? "" : hot === i ? "dk-hot" : "dk-dim";
        out += `<g class="${cls}" style="--k:${k++}"><path pathLength="1" d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + 70).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - 70).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.2"/></g>`;
      });
      marg.style.minHeight = `${last}px`;
      svg.innerHTML = out;
    };
    place();
    const t = setTimeout(place, 420);
    document.fonts?.ready.then(place);
    const ro = new ResizeObserver(place);
    ro.observe(work);
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [narrow, front, hot, hold, job, tied, pz, side, fresh, editing]);

  /* the letter's margin notes, level with their paragraph */
  useLayoutEffect(() => {
    const marg = margRef.current;
    if (!marg || narrow || front !== "letter") return;
    const place = () => {
      const M = marg.getBoundingClientRect();
      const head = marg.querySelector<HTMLElement>(".dk-verdict");
      let last = head ? head.offsetTop + head.offsetHeight + 30 : 0;
      marg.querySelectorAll<HTMLElement>("[data-at]").forEach((el) => {
        const t = document.getElementById(el.dataset.at!);
        if (!t) return;
        const y = Math.max(t.getBoundingClientRect().top - M.top - (el.classList.contains("dk-tip") ? 14 : 0), last);
        el.style.top = `${y}px`;
        last = y + el.offsetHeight + 14;
      });
      marg.style.minHeight = `${last}px`;
    };
    place();
    const t = setTimeout(place, 420);
    document.fonts?.ready.then(place);
    return () => clearTimeout(t);
  }, [narrow, front, job?.letter, tip, editing, pz]);

  /* a tap anywhere else lets go of a pinned ask, the grade's glass, the menu, an open page */
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (pinned && !t.closest(".dk-ask2")) {
        setPinned(false);
        setHot(-1);
      }
      if (pop && !t.closest(".dk-gpop, .dk-gbtn")) setPop(false);
      if (menu && !t.closest(".dk-tmenu, .dk-chipm")) setMenu(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [pinned, pop, menu]);

  /* hold the page, or Space: the original underneath */
  const canHold = !!job?.cv && front === "resume" && !editing;
  useEffect(() => {
    if (!canHold) return;
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("input, textarea, [contenteditable], button, a")) return;
      e.preventDefault();
      setHold(true);
    };
    const up = (e: KeyboardEvent) => e.code === "Space" && setHold(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [canHold]);
  const holdOn = (delay: number) => (e: RPointerEvent) => {
    if (!canHold || (e.target as HTMLElement).closest("button, a")) return;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHold(true), delay);
  };
  const holdOff = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHold(false);
  };

  /* the one-time tip: where a line of the letter comes from */
  useEffect(() => {
    if (job?.letter?.sourced && front === "letter") setTip(!localStorage.getItem(TIP_KEY));
  }, [job?.letter?.sourced, front]);
  const tipSeen = useCallback(() => {
    setTip(false);
    localStorage.setItem(TIP_KEY, "1");
  }, []);

  /* the letter opens at a phrase, onto the resume line beneath it */
  const openAt = useCallback(
    (m: string) => {
      const page = frontRef.current?.querySelector<HTMLElement>(".dk-lpage");
      const under = underRef.current;
      const el = page?.querySelector<HTMLElement>(`[data-m="${m}"]`);
      const marg = margRef.current;
      if (!page || !under || !el || !letterModel) return;
      const z = narrow ? 1 : pz;
      const pr = page.getBoundingClientRect();
      const rs = el.getClientRects();
      const last = rs[rs.length - 1];
      const lh = parseFloat(getComputedStyle(el.closest("p") || page).lineHeight) || 22;
      const red = el.classList.contains("dk-red");
      const y = Math.round((last.bottom - pr.top) / z + (lh - last.height / z) / 2) + (red ? 5 : 0);
      const gap = narrow ? GAP.narrow : GAP.wide;
      const [k, i] = m.split("-").map(Number);
      const mark = letterModel.paras[k]?.marks[i];
      let key: string | null = null;
      let dy = 0;
      let label = "";
      if (!red && mark?.line) {
        const lines: DocLine[] = [...under.querySelectorAll<HTMLElement>("[data-k]")].map((e) => ({ key: e.dataset.k!, text: e.textContent || "", section: "other" }));
        key = matchLine(lines, mark.line, 0.6);
        const src = key ? under.querySelector<HTMLElement>(`[data-k="${key}"]`) : null;
        if (src) {
          let top = 0;
          for (let n: HTMLElement | null = src; n && n !== under; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
          dy = y + gap / 2 - src.offsetHeight / 2 - top;
          // the section it sits in, for the margin
          let h: Element | null = src.closest("ul") || src;
          while (h && !h.classList.contains("dk-dh") && !h.classList.contains("dk-lhead")) h = h.previousElementSibling;
          label = h?.textContent ? cap(h.textContent.toLowerCase()) : "";
        }
      }
      const noteTop = marg ? (pr.top - marg.getBoundingClientRect().top) + (y + gap / 2) * z - 20 : 0;
      setOpened({ m, y, gap, red, dy, key, label, noteTop });
      setPhase("opening");
      requestAnimationFrame(() => requestAnimationFrame(() => setPhase("open")));
      if (tip) tipSeen();
    },
    [letterModel, narrow, pz, tip, tipSeen]
  );
  const closeOpen = useCallback((then?: () => void) => {
    setPhase("closing");
    setTimeout(() => {
      setOpened(null);
      setPhase("");
      then?.();
    }, 470);
  }, []);
  const toggleAt = (m: string) => {
    if (phase === "closing" || phase === "opening") return;
    if (opened?.m === m) return closeOpen();
    if (opened) return closeOpen(() => openAt(m));
    openAt(m);
  };
  useEffect(() => {
    if (!opened) return;
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!stackRef.current?.contains(t) && !t.closest(".dk-pill")) closeOpen();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [opened, closeOpen]);

  /* turning the sheets over */
  const flip = useCallback(
    (to?: Front) => {
      if (!job?.cv) {
        setNudge((n) => n + 1);
        return;
      }
      const next = to ?? (front === "resume" ? "letter" : "resume");
      if (next === front) return;
      setOpened(null);
      setPhase("");
      setHot(-1);
      setPinned(false);
      setPop(false);
      setEditing(false);
      setFront(next);
      setError("");
      const url = new URL(window.location.href);
      if (next === "letter") url.searchParams.set("p", "letter");
      else url.searchParams.delete("p");
      window.history.replaceState(null, "", url.toString());
      document.getElementById("dk-desk")?.scrollTo({ top: 0 });
    },
    [job?.cv, front]
  );

  /* actions */
  const tailor = useCallback(async () => {
    if (!job) return;
    if (!job.pro && !credits.hasSubscription && credits.credits < 1) return openNoCreditsModal();
    setError("");
    track("tailor_started", { score: job.fit });
    try {
      if (!job.pro) {
        setBusy("credit");
        const { res, data } = await post("/api/analyze/pro", { reportId: id });
        if (res.status === 402) {
          setBusy("");
          return openNoCreditsModal();
        }
        if (!res.ok) throw new Error(data.error || "That didn't work. Your credit is back.");
        setJob((j) => (j ? { ...j, pro: true } : j));
        refreshCredits();
      }
      setBusy("tailor");
      const { res, data } = await post("/api/cv/generate", { reportId: id });
      if (!res.ok || !data.cv) throw new Error("We couldn't write it. Try again; it won't take another credit.");
      setJob((j) => (j ? { ...j, cv: data.cv, tailored: null } : j));
      track("tailor_done", {});
      setFresh(true);
      setTimeout(() => setFresh(false), 2400);
      setBusy("");
      if (front !== "resume") flip("resume");
    } catch (e) {
      setBusy("");
      setError(e instanceof Error ? e.message : "That didn't work.");
    }
  }, [job, credits, id, openNoCreditsModal, refreshCredits, setJob, front, flip]);

  const writeLetter = useCallback(async () => {
    setError("");
    setMenu(false);
    setBusy("letter");
    setLate(false);
    const later = setTimeout(() => setLate(true), 16000);
    try {
      const { res, data } = await post("/api/cover-letter/generate", { reportId: id, tone, length, language: "en", existingLetterId: job?.letter?.id });
      if (!res.ok || !data.coverLetter?.content) throw new Error(data.error || "We couldn't write it. Try again.");
      const c = data.coverLetter;
      setJob((j) => (j ? { ...j, letter: { id: c.id, content: c.content, tone: c.tone, length: c.length, created_at: new Date().toISOString(), sourced: c.sourced || null } } : j));
      track("letter_written", { tone, length });
      setRewrite(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      clearTimeout(later);
      setBusy("");
    }
  }, [id, tone, length, job?.letter?.id, setJob]);

  // Done editing: save it and read it back against the resume.
  const check = useCallback(async () => {
    if (!job?.letter) return;
    const paragraphs = [...(frontRef.current?.querySelectorAll<HTMLElement>(".dk-lpage p[data-edit]") || [])].map((p) => p.innerText.trim()).filter(Boolean);
    setBusy("reading");
    setError("");
    try {
      const { res, data } = await post(`/api/letters/${job.letter.id}/check`, { paragraphs });
      if (!res.ok || !data.sourced) throw new Error(data.error || "We couldn't read it back. Try again.");
      setJob((j) => (j && j.letter ? { ...j, letter: { ...j.letter, content: data.content, sourced: data.sourced } } : j));
      setEditing(false);
      track("letter_edited", {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy("");
    }
  }, [job?.letter, setJob]);

  const fileName = (what: string) => `${(job?.cv?.contact?.name || "Resume").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "_")}_${what}_${(company || "job").replace(/[^\p{L}\p{N}]/gu, "")}.pdf`;

  const resumePdf = useCallback(async () => {
    if (!job?.cv) return;
    const { generateCVPDF } = await import("@/lib/pdf/cvGenerator");
    // The same ink as the page; without a colour of its own the PDF would fall back to blue.
    (await generateCVPDF({ ...job.cv, themeColor: job.cv.themeColor || INK })).save(fileName("Resume"));
    track("resume_downloaded", { score: job.tailored ?? undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.cv, job?.tailored, company]);

  const letterPdf = useCallback(async () => {
    if (!job?.letter) return;
    const { generateLetterPDF } = await import("@/lib/pdf/letterPdf");
    const doc = await generateLetterPDF({
      paragraphs: letterParagraphs(job.letter.content),
      name: job.cv?.contact?.name,
      contact: job.cv ? contactLine(job.cv) : undefined,
      date: longDate(job.letter.created_at),
    });
    doc.save(fileName("Cover_Letter"));
    track("letter_downloaded", {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.letter, job?.cv, company]);

  const downloadBoth = useCallback(async () => {
    await resumePdf();
    await letterPdf();
    setDone(true);
  }, [resumePdf, letterPdf]);

  const copyLetter = useCallback(async () => {
    if (!job?.letter) return;
    await navigator.clipboard.writeText(letterParagraphs(job.letter.content).join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }, [job?.letter]);

  if (missingReport)
    return (
      <Shell current={letters ? "letters" : "jobs"} title="Not found" back={{ href: ROUTES.APP.JOBS, label: "Jobs" }}>
        <div className="dk-inner">
          <h1 className="dk-say">
            This job isn&apos;t on your desk. <em>It may have been deleted.</em>
          </h1>
        </div>
      </Shell>
    );

  if (!job)
    return seen ? (
      <MatchingView
        posting={seen.posting}
        resume={seen.resume}
        title={seen.title}
        instant
        pill={
          <div className="dk-pill">
            <div className="dk-pane" aria-live="polite">
              <span className="dk-tx">
                <b className="dk-dots">Tying each ask to its line</b>
              </span>
            </div>
          </div>
        }
      />
    ) : letters ? (
      <Shell current="letters">{null}</Shell>
    ) : (
      <Shell current="jobs" title=" " back={{ href: ROUTES.APP.JOBS, label: "Jobs" }}>
        {null}
      </Shell>
    );

  const contact = job.cv ? contactLine(job.cv) : "";
  const asksReady = job.asks?.version === 3;
  const free = job.pro || credits.hasSubscription;
  const reds = letterModel?.reds ?? 0;
  const showLetter = front === "letter" && job.letter && !(busy === "letter");
  const score = job.cv ? job.tailored : job.fit;

  /* ---------- the pill: one next thing ---------- */
  const err = error ? (
    <small className="dk-err" role="alert">
      {error}
    </small>
  ) : null;
  const toneChip = (
    <button type="button" className="dk-chipm dk-hideP" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
      {cap(tone)} · {cap(length)}
      <svg viewBox="0 0 10 6" aria-hidden="true">
        <path d="M1 1l4 4 4-4" />
      </svg>
    </button>
  );
  const pill = (() => {
    if (busy)
      return (
        <div className="dk-pane" aria-live="polite">
          <span className="dk-tx">
            <b className="dk-dots">
              {busy === "credit"
                ? "Taking 1 credit"
                : busy === "tailor"
                  ? `Rewriting your resume in ${name}'s words`
                  : busy === "reading"
                    ? "Reading it against your resume"
                    : late
                      ? "Reading it back against your resume"
                      : "Writing from your resume's lines"}
            </b>
            <small className="dk-hideP">
              {busy === "letter"
                ? late
                  ? "Anything it doesn't back gets the red pen."
                  : `${cap(tone)} · ${cap(length)} · about 30 seconds`
                : busy === "reading"
                  ? "Anything it doesn't back gets the red pen."
                  : "This takes about half a minute."}
            </small>
          </span>
          <div className="dk-progress" aria-hidden="true" />
        </div>
      );
    if (editing)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            {error ? <b className="dk-err">{error}</b> : <b>Edit it right on the page.</b>}
            <small className="dk-hideP">When you&apos;re done, we read it against your resume.</small>
          </span>
          <button type="button" className="dk-btn dk-two" onClick={() => setEditing(false)}>
            Cancel
          </button>
          <button type="button" className="dk-btn" onClick={check}>
            Done
          </button>
        </div>
      );
    if (!job.cv)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>{front === "letter" ? "The letter comes with the tailored resume." : "Tailor it to their words."}</b>
            {err || (
              <small>
                {missing.length ? `Rewords what's true. Won't add the ${count(missing.length).toLowerCase()}.` : "Rewords what's true. Adds nothing that isn't."}
              </small>
            )}
          </span>
          <button type="button" className="dk-btn" onClick={tailor}>
            Tailor it {!free && <small>1 credit</small>}
          </button>
        </div>
      );
    if (done)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Both downloaded.</b>
            <small>Good luck with {name}.</small>
          </span>
          <Link className="dk-btn" href={ROUTES.APP.JOBS}>
            Your jobs
          </Link>
        </div>
      );
    if (!job.letter || rewrite) {
      if (front === "resume")
        return (
          <div className="dk-pane">
            <span className="dk-tx">
              <b>{job.tailored === null ? `Your resume for ${name}.` : `${job.tailored} for ${name}.`}</b>
              {err || <small className="dk-hideP">Next, the letter. It&apos;s free.</small>}
            </span>
            <button type="button" className="dk-btn dk-two dk-hideP" onClick={resumePdf}>
              PDF
            </button>
            <button type="button" className="dk-btn" onClick={() => flip("letter")}>
              Write the letter
            </button>
          </div>
        );
      return (
        <div className="dk-pane">
          <span className={`dk-tx ${err ? "" : "dk-hideP"}`}>
            <b>{rewrite ? "Write it again." : "Free with the tailored resume."}</b>
            {err || <small className="dk-hideP">Every line from your resume.</small>}
          </span>
          {toneChip}
          {rewrite && (
            <button type="button" className="dk-x" onClick={() => setRewrite(false)} aria-label="Keep this letter">
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" />
              </svg>
            </button>
          )}
          <button type="button" className="dk-btn" onClick={writeLetter}>
            {rewrite ? "Rewrite it" : "Write it"}
          </button>
        </div>
      );
    }
    return (
      <div className="dk-pane">
        <span className="dk-tx">
          {front === "letter" && reds ? (
            <b className="dk-err">
              {reds} {reds === 1 ? "line isn't" : "lines aren't"} on your resume.
            </b>
          ) : (
            <b>{front === "resume" && job.tailored !== null ? `${job.tailored} for ${name}.` : `Ready for ${name}.`}</b>
          )}
          {err || (
            <small className="dk-hideP">
              {front === "letter"
                ? reds
                  ? "They'll read both. Cut it, or add it to your resume if it's true."
                  : "Click the page to edit it."
                : "Your resume and letter are ready."}
            </small>
          )}
        </span>
        {front === "letter" && (
          <button type="button" className="dk-btn dk-two dk-hideP" onClick={() => setRewrite(true)}>
            Rewrite
          </button>
        )}
        <button type="button" className="dk-btn dk-two dk-hideP" onClick={copyLetter}>
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="dk-btn" onClick={downloadBoth}>
          Download both
        </button>
      </div>
    );
  })();

  /* ---------- the margin ---------- */
  const resumeMargin = (
    <>
      <div className="dk-verdict">
        <h2>
          {!asksReady
            ? "Reading the posting against your resume."
            : job.cv
              ? missing.length
                ? `The same ${count(missing.length).toLowerCase()}. Everything else, now in their words.`
                : "Everything they ask, now in their words."
              : missing.length
                ? `${count(missing.length)} ${missing.length === 1 ? "thing they ask for isn't" : "things they ask for aren't"} on your resume.`
                : "Your resume answers everything they ask."}
        </h2>
        {missing.length > 0 && (
          <div className="dk-misses">
            {missing.map(({ ask, i }, n) => (
              <div className="dk-ask2 dk-miss" key={i} style={{ "--k": n } as CSSProperties}>
                <q className="dk-q">{ask.ask}</q>
                <span className="dk-nt2 dk-pen">{missNote(ask)}</span>
              </div>
            ))}
          </div>
        )}
        {loose.length > 0 && (
          <div className="dk-misses dk-loose">
            {loose.map(({ ask, i }) => (
              <div className="dk-ask2" key={i}>
                <q className="dk-q">{ask.ask}</q>
                <span className="dk-nt2">Your resume may touch on this. We couldn&apos;t point to one line.</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {!narrow &&
        answered.map(({ ask, i, key }, n) => (
          <div
            key={i}
            style={{ "--k": n } as CSSProperties}
            className={`dk-ask2 dk-tied ${hot === i ? "dk-hot" : hot >= 0 ? "dk-dim" : ""}`}
            data-to={anchor(key!)}
            data-i={i}
            onMouseEnter={() => !pinned && setHot(i)}
            onMouseLeave={() => !pinned && setHot(-1)}
            onClick={() => {
              if (pinned && hot === i) {
                setPinned(false);
                setHot(-1);
              } else {
                setPinned(true);
                setHot(i);
              }
            }}
          >
            <q className="dk-q">{ask.ask}</q>
            {ask.section === "skills" && <span className="dk-nt2">Only in your skills list. A line that says where you used it counts for more.</span>}
          </div>
        ))}
    </>
  );

  const gapPara = letterModel?.gap ? letterModel.paras.findIndex((p) => p.text.toLowerCase().includes(letterModel.gap!.toLowerCase())) : -1;
  const letterMargin = (
    <>
      <div className="dk-verdict">
        {showLetter ? (
          letterModel?.sourced ? (
            <>
              <h2 className={reds ? "dk-err" : ""}>{reds ? `${reds} ${reds === 1 ? "line isn't" : "lines aren't"} on your resume.` : "Every line is from your resume."}</h2>
              <p className="dk-vsub">{reds ? "Tap one. There's nothing under it." : "Tap any yellow line. The page opens on your resume."}</p>
            </>
          ) : (
            <>
              <h2>Your letter for {name}.</h2>
              <p className="dk-vsub">Write it again to see where each line comes from.</p>
            </>
          )
        ) : (
          <>
            <h2>{busy === "letter" ? "Reading your resume." : letters ? `No letter for ${name} yet.` : "Your letter, written over your resume."}</h2>
            <p className="dk-vsub">
              {busy === "letter" ? "Each line it uses, it takes from your resume." : letters ? "It's written from your tailored resume's own lines. Free." : "Every line will come from the page underneath."}
            </p>
          </>
        )}
        {letters && showLetter && job.letter && (
          <p className="dk-lmeta">
            <span>Written {shortDate(job.letter.created_at)}</span>
            <span className="dk-hideP">
              {cap(job.letter.tone || "professional")} · {cap(job.letter.length || "medium")}
            </span>
            <Link href={`/jobs/${id}`}>Open the job ›</Link>
          </p>
        )}
      </div>
      {showLetter && !editing && tip && (
        <div className="dk-tip" data-at={narrow ? undefined : "dk-lp-0"}>
          <span className="dk-ti" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <circle cx="9" cy="9" r="5.5" />
              <path d="M13 13l4.5 4.5" />
            </svg>
          </span>
          <span>
            <b>Where is that from?</b>
            Tap a yellow line. The page opens there, with your resume underneath.
          </span>
          <button type="button" onClick={tipSeen}>
            Got it
          </button>
        </div>
      )}
      {showLetter && !narrow && !editing && gapPara >= 0 && (
        <p className={`dk-lnote ${opened ? "dk-off" : ""}`} data-at={`dk-lp-${gapPara}`}>
          {letterModel!.gap} is named as a gap, not claimed.
        </p>
      )}
      {!narrow && opened && !opened.red && (
        <p className={`dk-seenote ${phase === "open" ? "dk-on" : ""}`} style={{ top: opened.noteTop }}>
          From your resume
          {opened.label && <small>{opened.label}</small>}
        </p>
      )}
    </>
  );

  /* ---------- the sheets ---------- */
  const band = (
    <Band company={company} role={role} className="dk-clip">
      {done && (
        <span className="dk-tick" aria-label="Downloaded">
          <svg viewBox="0 0 24 20" aria-hidden="true">
            <path d="M2 11 C 4 12.5, 6 15, 8.5 18 C 12 11, 16 6, 22.5 2" />
          </svg>
        </span>
      )}
    </Band>
  );
  const resumeDoc = (under: boolean) =>
    job.cv && paper && !(hold && !under) ? (
      <CvDoc cv={job.cv} blocks={paper.blocks} changed={under ? undefined : paper.changed} {...(under ? { hot: opened?.key } : { ...docMarks, before, hot: hotKey })} />
    ) : (
      <PlainDoc text={job.original} {...(under ? { hot: opened?.key } : { ...docMarks, before, hot: hotKey })} />
    );
  const skeleton = (
    <article className={`dk-page dk-lpage dk-lskel ${busy === "letter" ? "dk-writing" : ""}`} aria-label="Your letter, not written yet">
      <div className="dk-doc dk-letter">
        <div className="dk-from">
          {job.cv?.contact?.name && <b>{job.cv.contact.name}</b>}
          {contact && <span>{contact}</span>}
        </div>
        <div className="dk-date">{longDate(new Date().toISOString())}</div>
        <p>Dear {company ? `${company} hiring team` : "hiring team"},</p>
        {[
          [100, 94, 62],
          [100, 97, 100, 48],
          [100, 92, 71],
          [58],
        ].map((ws, i) => (
          <div className="dk-lns" key={i}>
            {ws.map((w, j) => (
              <i key={j} style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
        <p className="dk-sig">
          Sincerely,
          <br />
          {job.cv?.contact?.name || ""}
        </p>
      </div>
    </article>
  );
  const isOpen = phase === "open";
  const letterProps = job.letter
    ? {
        letter: job.letter,
        name: job.cv?.contact?.name,
        contact,
        date: longDate(job.letter.created_at),
        narrow,
        sources: false,
        active: opened?.m ?? null,
      }
    : null;

  const onStackClick = (e: RMouseEvent) => {
    if (front !== "letter" || !showLetter || editing || busy) return;
    const t = e.target as HTMLElement;
    const m = t.closest<HTMLElement>("[data-m]");
    if (m && letterModel?.sourced) {
      e.stopPropagation();
      toggleAt(m.dataset.m!);
      return;
    }
    if (opened) return closeOpen();
    if (t.closest(".dk-lpage")) {
      if (tip) tipSeen();
      setEditing(true);
    }
  };

  const chips = (
    <div className={`dk-chips ${side && !narrow ? "dk-side" : ""}`}>
      {front === "resume" && job.cv && (
        <button
          type="button"
          className={`dk-glass dk-holdc ${hold ? "dk-on" : ""}`}
          onPointerDown={holdOn(0)}
          onPointerUp={holdOff}
          onPointerLeave={holdOff}
          onPointerCancel={holdOff}
          onContextMenu={(e) => e.preventDefault()}
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <rect x="2.5" y="3.5" width="13" height="11" rx="2" />
            <path d="M9 3.5v11" />
          </svg>
          Hold to compare
        </button>
      )}
      {!letters && (
        <button type="button" className={`dk-glass dk-ulab ${front === "resume" && job.cv && !job.letter ? "dk-next" : ""}`} onClick={() => flip()}>
          <DocIcon />
          {front === "resume" ? "Letter" : "Resume"}
        </button>
      )}
    </div>
  );

  return (
    <Shell
      current={letters ? "letters" : "jobs"}
      title={letters ? undefined : name}
      narrow={narrow}
      back={letters ? undefined : { href: ROUTES.APP.JOBS, label: "Jobs" }}
      className={`dk-jobdesk dk-onejob ${letters ? "dk-inletters" : ""}`}
      pill={
        <div className={`dk-pill ${nudge ? "dk-nudge" : ""}`} key={nudge}>
          {menu && (
            <div className="dk-tmenu" role="menu">
              <div className="dk-r" role="group" aria-label="Tone">
                <span>Tone</span>
                {TONES.map((t) => (
                  <button key={t} type="button" aria-pressed={tone === t} onClick={() => setTone(t)}>
                    {cap(t)}
                  </button>
                ))}
              </div>
              <div className="dk-r" role="group" aria-label="Length">
                <span>Length</span>
                {LENGTHS.map((l) => (
                  <button key={l} type="button" aria-pressed={length === l} onClick={() => setLength(l)}>
                    {cap(l)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {pill}
        </div>
      }
    >
      <div className={`dk-one ${narrow ? "dk-n" : ""} ${side && !narrow ? "" : "dk-chipsup"} ${arrive ? "dk-arrive" : ""}`} ref={workRef}>
        <aside className={`dk-marg ${opened ? "dk-seeing" : ""}`} ref={margRef} aria-label={front === "resume" ? "What they ask for" : "Where the letter comes from"}>
          {front === "resume" ? resumeMargin : letterMargin}
        </aside>

        {letters && narrow && letters.tabs(true)}
        <div className="dk-stk" ref={stackRef} onClick={onStackClick} style={opened ? { marginBottom: opened.gap * (narrow ? 1 : pz) } : undefined}>
          {chips}
          {pop && (
            <div className="dk-gpop" role="dialog" aria-label="Your grade">
              <b>
                {score ?? "…"} for {name}.
              </b>
              <p>{job.cv ? `It was ${job.fit} before tailoring.` : "How much of what they ask for your resume shows, in their words."}</p>
              <MatchedWith job={job} id={id} />
            </div>
          )}
          <div className="dk-zoom" style={narrow ? undefined : { zoom: pz }}>
            {letters && !narrow && letters.tabs(false)}
            <div
              ref={underRef}
              className={`dk-under2 ${front === "letter" ? "dk-ur" : job.letter ? "" : "dk-dash"} ${opened ? "dk-see" : ""} ${opened?.red ? "dk-gone" : ""}`}
              style={opened ? { height: `calc(100% + ${opened.gap}px)` } : undefined}
              onClick={(e) => {
                e.stopPropagation();
                if (opened) closeOpen();
                else if (!letters) flip();
              }}
              aria-hidden="true"
            >
              {front === "letter" && (
                <div className="dk-uin" style={opened && !opened.red && isOpen ? { transform: `translateY(${opened.dy}px)` } : undefined}>
                  {resumeDoc(true)}
                </div>
              )}
            </div>
            {band}
            <div ref={frontRef} key={front} className={`dk-front ${front === "letter" ? "dk-fl" : ""}`}>
              {front === "resume" ? (
                <article
                  className={`dk-page dk-rpage ${hold ? "dk-orig" : ""} ${fresh ? "dk-fresh" : ""} ${job.cv ? "dk-holdable" : ""}`}
                  aria-label={`Your resume for ${name}`}
                  onPointerDown={holdOn(220)}
                  onPointerUp={holdOff}
                  onPointerLeave={holdOff}
                  onPointerCancel={holdOff}
                >
                  <button type="button" className="dk-gbtn" aria-label="About this grade" onClick={() => setPop((v) => !v)}>
                    <Grade value={hold ? job.fit : score} was={job.cv && !hold && job.tailored !== null ? job.fit : null} size="lg" />
                  </button>
                  {hold && <span className="dk-origlbl">Your original</span>}
                  {resumeDoc(false)}
                </article>
              ) : showLetter && letterProps ? (
                <LetterPage
                  key={`${job.letter!.id}-${editing}`}
                  {...letterProps}
                  label={`Your letter for ${name}`}
                  editing={editing}
                  className={editing ? "" : "dk-editable"}
                  style={opened ? { clipPath: `inset(-120px -120px calc(100% - ${opened.y}px) -120px)` } : undefined}
                />
              ) : (
                skeleton
              )}
            </div>
            {opened && letterProps && (
              <>
                <LetterPage
                  {...letterProps}
                  label=""
                  copy
                  className="dk-lower"
                  style={{ clipPath: `inset(${opened.y}px -120px -120px -120px)`, transform: isOpen ? `translateY(${opened.gap}px)` : "translateY(0)" }}
                />
                <div className={`dk-slit ${opened.red ? "dk-void" : ""} ${isOpen ? "dk-on" : ""}`} style={{ top: opened.y, height: opened.gap }} aria-hidden="true">
                  {opened.red && <span>Nothing on your resume says this.</span>}
                </div>
              </>
            )}
          </div>
        </div>
        <svg className="dk-threads" ref={svgRef} aria-hidden="true" />
      </div>
    </Shell>
  );
}
