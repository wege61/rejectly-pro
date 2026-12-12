"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type DragEvent, type KeyboardEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { takePendingFile } from "@/lib/scan/pending";
import { track } from "@/lib/analytics";
import { PRICING, ROUTES } from "@/lib/constants";
import { useAuth } from "@/hooks/useAuth";
import { saveScan, loadScan } from "@/lib/ats/savedScan";
import { BEFORE_TEXT } from "@/components/marketing/hero/parserLensRows";
import { CIRCLE, PublicShell } from "@/components/public/Public";
import type { ATSCheckResult } from "@/types/atsCheck";
import { PillBox, Root } from "./AtsCheck.styles";

/*
 * The free ATS checker. The page is the demo.
 *  - upload: Maya's designed resume under a glass you drag. Under the glass is the
 *    text an applicant tracking system pulls out of it; around it is her design.
 *    Drop a file anywhere, or choose one from the pill.
 *  - scanning: the text we really pulled out of your file, read top to bottom by
 *    the same glass, while the 19 checks count up beside it.
 *  - result: the sheet moves right, the margin fills with red pen. Each failed
 *    check is a note tied to the line it is about, when there is one. "All 19"
 *    lists every check with its points. "Fix it for me" hands this scan to the
 *    ATS optimizer (1 credit) through the visitor's browser.
 */

type Stage = "upload" | "scanning" | "result";
type View = "notes" | "all" | "fix";

const MAX_BYTES = 5 * 1024 * 1024;
const MAYA_FILE = "maya_chen_resume.pdf";
const OPTIMIZER_HANDOFF = `${ROUTES.APP.ATS_OPTIMIZER}?from=scan`;
const CATEGORY_NAMES: Record<string, string> = {
  format: "Format and parsing",
  structure: "Sections",
  keywords: "Content",
  readability: "Readability",
};
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];

type Check = NonNullable<ATSCheckResult["categories"]["format"]["checks"]>[number];

function checksOf(result: ATSCheckResult) {
  return (Object.keys(CATEGORY_NAMES) as (keyof ATSCheckResult["categories"])[]).map((key) => {
    const cat = result.categories[key];
    return { key, name: CATEGORY_NAMES[key], earned: cat.earnedPoints, max: cat.maxPoints, checks: (cat.checks ?? []) as Check[] };
  });
}

function verdict(score: number) {
  if (score >= 80) return "Reads cleanly.";
  if (score >= 60) return "Readable, but it’s losing points.";
  if (score >= 40) return "Parts of it get misread.";
  return "Hard for an ATS to read.";
}

/* ---------------------------------------------------------------- the red pen */

/* What each failed check says in the margin: the finding, then what it means. */
const NOTE: Record<string, [string, string]> = {
  single_column: ["Two columns read as one.", "Lines that sit side by side run together."],
  no_pipes: ["Table rows.", "Pipes repeat down the page, so it reads like a table."],
  contact_in_body: ["No contact details in the text.", "An email or phone in a header may never arrive."],
  standard_bullets: ["Unusual bullets.", "Use -, * or •. Others can come out as noise."],
  no_special_chars: ["Symbols come out as noise.", "Emoji and icons don’t survive the trip."],
  no_creative_dividers: ["Decorative lines.", "Rows of ═ or ★ break the sections apart."],
  has_experience: ["No Experience heading.", "Call it Experience, or Projects."],
  has_education: ["No Education heading.", "Your degree is read from under it."],
  has_skills: ["No Skills heading.", "Skills are read from under it."],
  has_email: ["No email.", "It needs one to make your profile."],
  has_phone: ["No phone number.", "Write it out in one standard format."],
  has_linkedin: ["No LinkedIn link.", "Many systems use it to fill in your profile."],
  has_summary: ["No summary.", "One line at the top is enough."],
  quantified_achievements: ["No numbers anywhere.", "Add numbers you can back up: team size, users, records."],
  consistent_dates: ["Dates in more than one format.", "Pick one, like June 2026, and use it everywhere."],
  has_skills_listed: ["Few skills it can read.", "List them one by one, not inside sentences."],
  word_count: ["The length is off.", "Aim for 150 to 800 words."],
  white_space: ["Sections run together.", "Leave a blank line between them."],
  bullet_structure: ["Bullets missing or too long.", "Keep each one to a line or two."],
};

const SYMBOL = /[←-⇿⌀-⏿■-➿⬀-⯿\u{1F300}-\u{1FAFF}]/u;
const ODD_BULLET = /^\s*[➢➤►▶▪▫◦❖✓✔✗➔→◆◇■□●○★☆]\s/;
const DIVIDER = /([═━─_=*★~#])\1{2,}/;
const DATE = /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{2,4}|(?:19|20)\d{2}\s*[–—-]\s*(?:(?:19|20)\d{2}|present))\b/i;
const BULLET = /^\s*[-*•●▪◦➢➤►✓✔]\s+/;

/* The line a failed check is about, if one line is. -1 when it's about the whole page. */
function locate(id: string, lines: string[]): number {
  const find = (fn: (l: string) => boolean) => lines.findIndex(fn);
  switch (id) {
    case "single_column": return find((l) => /\S {5,}\S/.test(l));
    case "no_pipes": return find((l) => (l.match(/\|/g) ?? []).length >= 2);
    case "standard_bullets": return find((l) => ODD_BULLET.test(l));
    case "no_special_chars": return find((l) => SYMBOL.test(l));
    case "no_creative_dividers": return find((l) => DIVIDER.test(l));
    case "consistent_dates": return find((l) => DATE.test(l));
    case "quantified_achievements": return find((l) => BULLET.test(l) && !/\d/.test(l));
    case "bullet_structure": return find((l) => BULLET.test(l) && l.length > 200);
    case "word_count": {
      for (let i = lines.length - 1; i >= 0; i--) if (lines[i].trim()) return i;
      return -1;
    }
    default: return -1;
  }
}

/* The text as the sheet shows it: no trailing spaces, never two blank lines in a row. */
function sheetLines(text: string) {
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    const l = raw.replace(/\s+$/, "").replace(/\t/g, "    ");
    if (!l && (!out.length || !out[out.length - 1])) continue;
    out.push(l);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  return out.slice(0, 70);
}

interface Note { id: string; at: number; title: string; body: string; points: number }

/* ---------------------------------------------------------------- Maya, as designed and as read */

const MayaFile = () => (
  <div className="cv2">
    <div className="sd">
      <h5>Contact me</h5>
      (555) 014-2290<br />maya.chen@mail.com<br />Lakeside, CA<br />linkedin.com/in/mayachen
      <h5>Computer skills</h5>
      <div className="pie" />
      <div className="lg">
        <i style={{ background: "#f7b32b" }} />Excel<br />
        <i style={{ background: "#e76f51" }} />SQL<br />
        <i style={{ background: "#8ecae6" }} />Python<br />
        <i style={{ background: "#cdb4db" }} />Tableau
      </div>
    </div>
    <div className="mn">
      <h3>Maya Chen ◆</h3>
      <p className="tgl">Student</p>
      <h5>Profile</h5>
      Economics student who loves working with data.
      <h5>Experience</h5>
      <b>Halden Analytics</b><br />Intern
      <ul><li>Helped the team with weekly reports in Tableau</li><li>Responsible for data entry tasks</li><li>Attended client meetings</li></ul>
      <h5>Projects</h5>
      <b>Group project predicting churn</b>
      <ul><li>Used Python and made charts for class</li></ul>
      <b>Social media for Marketing Society</b>
      <h5>Education</h5>
      <b>Lakeside University</b><br />Economics, in progress
    </div>
  </div>
);

const MayaText = () => (
  <div className="atx">
    <span className="l">Maya Chen <span className="bad">◆</span></span>
    <span className="l">Student</span>
    <span className="l" />
    <span className="l"><span className="bad">Contact Me          Profile</span></span>
    <span className="l"><span className="bad">(555) 014-2290      Economics student who loves</span></span>
    <span className="l"><span className="bad">maya.chen@mail.com  working with data.</span></span>
    <span className="l">Lakeside, CA</span>
    <span className="l">linkedin.com/in/mayachen</span>
    <span className="l" />
    <span className="l">Computer Skills</span>
    <span className="gap" />
    <span className="l">Experience</span>
    <span className="l">Halden Analytics <span className="dim">· no dates</span></span>
    <span className="l">Intern</span>
    <span className="l">• Helped the team with weekly reports in Tableau</span>
    <span className="l">• <span className="bad">Responsible for data entry tasks</span></span>
    <span className="l">• Attended client meetings</span>
    <span className="l" />
    <span className="l">Projects</span>
    <span className="l">Group project predicting churn</span>
    <span className="l">• Used Python and made charts for class</span>
    <span className="l">Social media for Marketing Society</span>
    <span className="l" />
    <span className="l">Education</span>
    <span className="l">Lakeside University</span>
    <span className="l">Economics, in progress</span>
  </div>
);

/* The user's own text, one line per row. Failed lines get the red pen; on narrow screens the note sits under its line. */
function UserText({ lines, notes }: { lines: string[]; notes: Note[] }) {
  return (
    <div className="atx">
      {lines.map((l, i) => {
        const here = notes.filter((n) => n.at === i);
        return (
          <span key={i} className="l-wrap">
            <span className="l" data-l={i}>
              {here.length ? <span className="bad">{l}</span> : l}
            </span>
            {here.map((n) => (
              <span key={n.id} className="they">{n.title} {n.body}</span>
            ))}
          </span>
        );
      })}
    </div>
  );
}

const Arrows = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9l4-4 4 4M8 15l4 4 4-4" /></svg>
);

const Grade = ({ value }: { value: number }) => (
  <span className="ac-grade" aria-hidden="true">
    <span className={`gr ${value >= 80 ? "ok" : ""}`}>
      <svg viewBox="0 0 92 74"><path pathLength={1} d={CIRCLE} /></svg>
      <b>{value}</b>
    </span>
  </span>
);

interface Thread { d: string; cx: number; cy: number }

/* ---------------------------------------------------------------- component */

export function AtsCheck({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { user } = useAuth();
  const [stage, setStage] = useState<Stage>("upload");
  const [view, setView] = useState<View>("notes");
  const [fileName, setFileName] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<ATSCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checksOn, setChecksOn] = useState(0);
  const [y, setY] = useState(30);
  const [xh, setXh] = useState(780);
  const [threads, setThreads] = useState<Thread[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef(0);
  const touched = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const xs = useRef<HTMLDivElement>(null);
  const res = useRef<HTMLDivElement>(null);
  const rns = useRef<HTMLDivElement>(null);
  const verdictRef = useRef<HTMLHeadingElement>(null);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    cancelAnimationFrame(raf.current);
  };
  useEffect(() => stop, []);

  // Coming back from signup with a saved scan: show it again.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("restore") !== "1") return;
    const saved = loadScan();
    if (!saved) return;
    setFileName(saved.fileName);
    setText(saved.text);
    setResult(saved.result);
    setStage("result");
  }, []);

  const lines = text ? sheetLines(text) : [];
  const cats = result ? checksOf(result) : [];
  const allChecks = cats.flatMap((c) => c.checks);
  const failed = allChecks.filter((c) => !c.passed);
  const notes: Note[] = failed
    .map((c) => {
      const [title, body] = NOTE[c.id] ?? [c.name, c.suggestion ?? ""];
      return { id: c.id, at: locate(c.id, lines), title, body, points: c.points };
    })
    .sort((a, b) => (a.at < 0 ? 1e4 : a.at) - (b.at < 0 ? 1e4 : b.at));

  // The glass reads the whole height of the sheet: keep the magnified copy as tall as it.
  useLayoutEffect(() => {
    const el = xs.current;
    if (!el) return;
    const sync = () => setXh(el.offsetHeight);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stage, text]);

  // On arrival the glass slides down the page and back once, to show what it does.
  useEffect(() => {
    if (stage !== "upload" || reduce) return;
    const t = setTimeout(() => {
      if (touched.current) return;
      const t0 = performance.now();
      const run = (now: number) => {
        if (touched.current) return;
        const k = Math.min(1, (now - t0) / 2400);
        setY(30 + (92 - 30) * Math.sin(k * Math.PI));
        if (k < 1) raf.current = requestAnimationFrame(run);
        else setY(30);
      };
      raf.current = requestAnimationFrame(run);
    }, 700);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf.current);
    };
  }, [stage, reduce]);

  const run = useCallback(
    async (name: string, getText: () => Promise<string>) => {
      stop();
      touched.current = true;
      setError(null);
      setFileName(name);
      setResult(null);
      setText("");
      setChecksOn(0);
      setView("notes");
      setY(0);
      setStage("scanning");
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      track("scan_started", { source: "ats_check" });
      const started = Date.now();
      try {
        const cvText = await getText();
        setText(cvText);
        const r = await fetch("/api/ats/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvText }),
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.result) throw new Error(data.error || "We couldn't read that file. Try a PDF or DOCX with real text in it.");
        setResult(data.result);
        track("scan_completed", { source: "ats_check", score: data.result.overallScore });
        // The glass reads the page while the checks count up: about as long as the request took, at least a moment.
        const total = reduce ? 0 : Math.max(3200 - (Date.now() - started), 1800);
        if (total) {
          const t0 = performance.now();
          const tick = (now: number) => {
            const k = Math.min(1, (now - t0) / total);
            setY(k * 100);
            setChecksOn(Math.floor(k * 19));
            if (k < 1) raf.current = requestAnimationFrame(tick);
          };
          raf.current = requestAnimationFrame(tick);
        }
        timers.current.push(setTimeout(() => { setChecksOn(19); setStage("result"); }, total + 350));
      } catch (e) {
        track("scan_failed", { source: "ats_check" });
        setStage("upload");
        setY(30);
        setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      }
    },
    [reduce]
  );

  const onFile = (file: File | undefined | null) => {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) return setError("Please upload a PDF or DOCX file.");
    if (file.size > MAX_BYTES) return setError("That file is over 5 MB. Please upload a smaller one.");
    run(file.name, async () => {
      const form = new FormData();
      form.append("file", file);
      const r = await fetch("/api/ats/parse", { method: "POST", body: form });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.text) throw new Error(data.error || "We couldn't pull text out of that file. Scanned images can't be read; try exporting it again as a PDF or DOCX.");
      return data.text as string;
    });
  };

  // A resume picked or dropped on another public page: scan it straight away.
  useEffect(() => {
    const file = takePendingFile();
    if (file) onFile(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  // The verdict takes focus once the result is in.
  useEffect(() => {
    if (stage !== "result") return;
    verdictRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // Margin notes: each as close to its line as the notes above allow, then a thread to the line.
  const layout = useCallback(() => {
    const box = rns.current;
    const root = res.current;
    if (!box || !root || window.innerWidth < 1000) {
      setThreads([]);
      return;
    }
    const rb = root.getBoundingClientRect();
    const top0 = box.getBoundingClientRect().top - rb.top;
    let last = 0;
    const out: Thread[] = [];
    for (const el of Array.from(box.children as HTMLCollectionOf<HTMLElement>)) {
      const at = el.dataset.at;
      const line = at ? root.querySelector<HTMLElement>(`.ac-sheet [data-l="${at}"]`) : null;
      const r = line?.getBoundingClientRect();
      const want = r ? r.top - rb.top - top0 - 4 : last;
      const yy = Math.max(want, last);
      el.style.top = `${yy}px`;
      last = yy + el.offsetHeight + 14;
      if (!r) continue;
      const b = el.querySelector("b");
      if (!b) continue;
      const range = document.createRange();
      range.selectNodeContents(b);
      const rs = range.getClientRects();
      const ll = rs[rs.length - 1];
      if (!ll) continue;
      const x1 = ll.right - rb.left + 12;
      const y1 = ll.top - rb.top + ll.height / 2;
      const x2 = r.left - rb.left - 8;
      const y2 = r.top - rb.top + Math.min(10, r.height / 2);
      const k = Math.max(30, (x2 - x1) * 0.5);
      out.push({ d: `M${x1} ${y1} C${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`, cx: x2, cy: y2 });
    }
    box.style.height = `${last}px`;
    setThreads(out);
  }, []);

  useLayoutEffect(() => {
    if (stage !== "result" || view === "all") {
      setThreads([]);
      return;
    }
    layout();
    const t = setTimeout(layout, 450);
    window.addEventListener("resize", layout);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", layout);
    };
  }, [stage, view, layout, text]);

  /* ---- the glass, dragged */
  const moveTo = (clientY: number) => {
    const el = xs.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setY(Math.max(4, Math.min(97, ((clientY - r.top) / r.height) * 100)));
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (stage !== "upload") return;
    // On touch screens the page scrolls under a finger; only the knob moves the glass there.
    if (e.pointerType !== "mouse" && !(e.target as HTMLElement).closest(".knob")) return;
    touched.current = true;
    cancelAnimationFrame(raf.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e.clientY);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (stage !== "upload" || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    moveTo(e.clientY);
  };
  const onKey = (e: KeyboardEvent<HTMLSpanElement>) => {
    const step = e.key === "ArrowDown" ? 4 : e.key === "ArrowUp" ? -4 : e.key === "PageDown" ? 20 : e.key === "PageUp" ? -20 : 0;
    if (!step) return;
    e.preventDefault();
    touched.current = true;
    cancelAnimationFrame(raf.current);
    setY((v) => Math.max(4, Math.min(97, v + step)));
  };

  /* ---- a file dropped anywhere on the page */
  const [dragging, setDragging] = useState(false);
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
      onFile(e.dataTransfer.files[0]);
    },
  };

  const handOff = (to: string) => {
    if (result) saveScan({ fileName, text, result });
    router.push(user ? to : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(to)}`);
  };

  const reset = () => {
    stop();
    touched.current = false;
    setStage("upload");
    setResult(null);
    setText("");
    setError(null);
    setY(30);
    window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
  };

  const score = result?.overallScore ?? 0;
  const price = `$${PRICING.SINGLE.price}`;
  const passed = allChecks.length - failed.length;

  /* ---- the pill */
  let pill;
  if (stage === "upload") {
    pill = (
      <PillBox className="pb-pane">
        <span className="pb-tx">
          <b>Now try yours.</b>
          {error ? <small className="ac-err" role="alert">{error}</small> : <small>Drop a PDF or Word file anywhere. Free, and we don’t keep it.</small>}
        </span>
        <button type="button" className="pb-btn" onClick={() => input.current?.click()}>Choose a file</button>
      </PillBox>
    );
  } else if (stage === "scanning") {
    pill = (
      <PillBox className="pb-pane">
        <span className="pb-tx" aria-live="polite">
          <b>Reading your resume.</b>
          <small>A few seconds.</small>
        </span>
        {result && (
          <button type="button" className="pb-btn two" onClick={() => { stop(); setChecksOn(19); setStage("result"); }}>Skip</button>
        )}
      </PillBox>
    );
  } else if (view === "fix") {
    pill = (
      <PillBox className="ac-fixp pb-big">
        <p><b>We rebuild it as one clean column</b> with standard headings and plain bullets, keep every fact you wrote, and score it again.</p>
        <div className="row2">
          <small>1 credit. Credits never expire.</small>
          {user ? (
            <button type="button" className="pb-btn two" onClick={() => setView("notes")}>Not now</button>
          ) : (
            <button type="button" className="pb-btn two" onClick={() => handOff(`${ROUTES.PUBLIC.ATS_CHECK}?restore=1`)}>Save the scan, free</button>
          )}
          <button type="button" className="pb-btn" onClick={() => handOff(OPTIMIZER_HANDOFF)}>Fix it · {price}</button>
        </div>
      </PillBox>
    );
  } else {
    pill = (
      <PillBox className="pb-pane">
        <span className="pb-tx">
          <b>
            {score}.
            <span className="ac-long">{failed.length ? ` ${WORDS[failed.length] ?? failed.length} ${failed.length === 1 ? "thing" : "things"} to fix.` : " Every check passes."}</span>
          </b>
          <small className="pb-hide-p">{view === "all" ? "All 19 checks are free." : user ? "Or scan another file." : "Or save the scan, free."}</small>
        </span>
        <button type="button" className="pb-btn two" onClick={() => setView(view === "all" ? "notes" : "all")}>{view === "all" ? "Notes" : "All 19"}</button>
        {failed.length > 0 && (
          <button type="button" className="pb-btn" onClick={() => setView("fix")}>
            Fix it for me <span className="ac-price">{price}</span>
          </button>
        )}
      </PillBox>
    );
  }

  const glass = stage !== "result";
  const sheetStyle = { "--y": `${glass ? y : 100}%`, "--yn": glass ? y : 100, "--xh": `${xh}px` } as CSSProperties;

  const sheet = (
    <div className="ac-stage">
      <div
        ref={xs}
        className={`ac-sheet ${stage === "upload" ? "maya" : "own"} ${stage}`}
        style={sheetStyle}
        onPointerDown={onDown}
        onPointerMove={onMove}
      >
        <div className="lay text">{stage === "upload" ? <MayaText /> : <UserText lines={lines} notes={stage === "result" ? notes : []} />}</div>
        {stage === "upload" && (
          <div className="lay file" aria-hidden="true"><MayaFile /></div>
        )}
        {stage === "scanning" && !text && (
          <div className="ac-wait" aria-hidden="true"><i style={{ width: "40%" }} /><i style={{ width: "72%" }} /><i style={{ width: "64%" }} /><i style={{ width: "80%" }} /><i style={{ width: "52%" }} /></div>
        )}
        {glass && (
          <div className="lens" aria-hidden="true">
            <div className="lzc">{stage === "upload" ? <MayaText /> : <UserText lines={lines} notes={[]} />}</div>
          </div>
        )}
        {stage === "upload" && (
          <>
            <span
              className="knob"
              role="slider"
              tabIndex={0}
              aria-label="Move the glass"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(y)}
              onKeyDown={onKey}
            >
              <Arrows />
            </span>
            <span className="tagu" aria-hidden="true"><b>Under the glass</b> what an ATS reads</span>
            <span className="tagd" aria-hidden="true"><b>Around it</b> what Maya made</span>
          </>
        )}
        {stage === "result" && <Grade value={score} />}
      </div>
    </div>
  );

  return (
    <PublicShell current="home" pill={pill} onDrop={drop}>
      <Root>
        <input
          ref={input}
          type="file"
          accept=".pdf,.docx,.doc"
          hidden
          aria-label="Upload your resume"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className={`ac-drop ${dragging ? "on" : ""}`} aria-hidden="true"><span>Drop it anywhere</span></div>

        {stage === "upload" ? (
          <div className="ac-hero">
            <h1>Drag the glass.</h1>
            <p className="lede">Under the glass is what an applicant tracking system reads from Maya’s resume. Around it is what she designed. Then drop yours on the page.</p>
            {sheet}
            <p className="ac-alt">
              No file handy?{" "}
              <button type="button" onClick={() => run(MAYA_FILE, async () => BEFORE_TEXT)}>Scan Maya’s resume</button>
            </p>
          </div>
        ) : (
          <div ref={res} className={`ac-res ${stage}`}>
            <div className="lft">
              <span className="fname"><i aria-hidden="true" />{fileName}</span>
              {stage === "scanning" ? (
                <>
                  <div className="verd"><h1>Reading it…</h1></div>
                  <div className="cnt" aria-live="polite">
                    <span className="n">{checksOn}</span>
                    <span className="of">of 19 checks</span>
                    {(() => {
                      const c = checksOn > 0 ? allChecks[checksOn - 1] : null;
                      return <span className={`now ${c && !c.passed ? "x" : ""}`}>{c ? `${c.name}${c.passed ? "" : ", costs points"}` : text ? "" : "Pulling the text out of your file"}</span>;
                    })()}
                  </div>
                </>
              ) : (
                <>
                  <div className="verd">
                    <h1 ref={verdictRef} tabIndex={-1}>{verdict(score)}</h1>
                    <p>
                      {view === "all" ? (
                        <><b>{passed} of 19 pass.</b> Every check, with what it’s worth.</>
                      ) : failed.length === 0 ? (
                        <><b>Every one of the 19 checks passes.</b> See them all, with their points.</>
                      ) : (
                        <><b>{WORDS[failed.length]} {failed.length === 1 ? "thing it trips on" : "things it trips on"},</b> each tied to its line where there is one.</>
                      )}
                    </p>
                    <button type="button" className="ac-again" onClick={reset}>Scan another file</button>
                  </div>
                  {view === "all" ? (
                    <div className="c19">
                      {cats.map((g) => (
                        <div key={g.key}>
                          <h2>{g.name}<span>{g.earned} / {g.max}</span></h2>
                          {g.checks.map((ch) => (
                            <div key={ch.id} className={`r ${ch.passed ? "" : "x"}`}>
                              <i aria-label={ch.passed ? "Passes" : "Fails"}>{ch.passed ? "✓" : "✗"}</i>
                              <span>{ch.name}</span>
                              <em>{ch.passed ? `+${ch.points}` : `−${ch.points}`}</em>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="rns" ref={rns}>
                        {notes.map((n) => (
                          <div key={n.id} className="rn" data-at={n.at >= 0 ? n.at : undefined}>
                            <b>{n.title}<small>−{n.points}</small></b>
                            {n.body}
                          </div>
                        ))}
                      </div>
                      {notes.some((n) => n.at < 0) && (
                        <ul className="rnl">
                          {notes.filter((n) => n.at < 0).map((n) => (
                            <li key={n.id}><b>{n.title}<small>−{n.points}</small></b> {n.body}</li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
            {sheet}
            <svg className="threads pen" aria-hidden="true">
              {threads.map((t, i) => (
                <g key={i}>
                  <path className="draw" pathLength={1} d={t.d} />
                  <circle cx={t.cx} cy={t.cy} r={2.2} />
                </g>
              ))}
            </svg>
          </div>
        )}
      </Root>
      {children}
    </PublicShell>
  );
}

export default AtsCheck;
