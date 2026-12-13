"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { takePendingFile } from "@/lib/scan/pending";
import { track } from "@/lib/analytics";
import { PRICING, ROUTES } from "@/lib/constants";
import { useAuth } from "@/hooks/useAuth";
import { saveScan, loadScan } from "@/lib/ats/savedScan";
import { BEFORE_TEXT } from "@/components/marketing/hero/parserLensRows";
import { CIRCLE } from "@/components/public/Public";
import { Root } from "@/components/ats-check/AtsCheck.styles";
import { ATS_FAQS } from "@/components/ats-check/faq";
import type { ATSCheckResult } from "@/types/atsCheck";
import { clamp, io } from "../kit";
import { Maya } from "../maya";
import { Foot, PillText, useKit } from "../Shell";
import { AtsRoot } from "./Ats.styles";

/*
 * The free ATS scan.
 *  - upload: a glass you drag over Maya's resume shows what an applicant tracking system reads
 *    in it (scrolling moves it too); then a slot for yours, and what comes back: her page with
 *    the pen's notes and a circled 54. Drop a file anywhere, or choose one from the pill.
 *  - scanning: the text we really pulled out of your file, read top to bottom by a glass,
 *    while the 19 checks count up beside it.
 *  - result: the margin fills with red pen, each failed check tied to its line where there is
 *    one. "All 19" lists every check with its points. "Fix it for me" hands this scan to the
 *    ATS optimizer (1 credit) through the visitor's browser.
 */

const SAMPLE_NOTES = [
  { t: "side", c: "l", b: "Contact details in a side column", s: "Read into the middle of her profile." },
  { t: "sk", c: "l", b: "Skills in a table", s: "Read cell by cell." },
  { t: "exp", c: "r", b: "No dates on any job", s: "Filters for “1+ year” can’t count it." },
  { t: "resp", c: "r", b: "“Responsible for data entry”", s: "What she was given, not what she did." },
  { t: "edu", c: "r", b: "“In progress”, no date", s: "Graduation filters skip her." },
] as const;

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

const Grade = ({ value }: { value: number }) => (
  <span className="ac-grade" aria-hidden="true">
    <span className={`gr ${value >= 80 ? "ok" : ""}`}>
      <svg viewBox="0 0 92 74"><path pathLength={1} d={CIRCLE} /></svg>
      <b>{value}</b>
    </span>
  </span>
);

interface Thread { d: string; cx: number; cy: number }

/* ---------------------------------------------------------------- the landing: Maya under the glass */

function Landing({ onPick, onMaya, error }: { onPick: () => void; onMaya: () => void; error: string | null }) {
  return (
    <>
      <section className="scene gl" id="gl">
        <div className="stick">
          <div className="stage">
            <div>
              <h1 className="h1">Drag the glass.</h1>
              <p className="lede">Under it is what an applicant tracking system reads in this resume. Or just scroll: it moves down the page with you.</p>
            </div>
            <div className="sh" id="sh" aria-hidden="true">
              <div className="pg" id="pg">
                <Maya />
              </div>
              <div className="lens" id="lens">
                <span className="knob" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="yours wrap">
        <h2 className="h2">Now yours.</h2>
        <p className="lede" style={{ marginLeft: "auto", marginRight: "auto" }}>
          The same 19 checks, on your own lines, in about ten seconds.
        </p>
        <div className="slot">
          <b>Drop your resume here.</b>
          <span>PDF or Word, up to 5 MB.</span>
          <button className="btn" type="button" onClick={onPick}>
            Choose a file
          </button>
        </div>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <p className="alt">
          No file handy?{" "}
          <button type="button" onClick={onMaya}>
            Scan Maya’s resume
          </button>
        </p>
      </section>

      <section className="back wrap">
        <h2 className="h2">What comes back: a pen on your page.</h2>
        <p className="lede">Your score out of 100, and a note on each line that caused a problem. Here is Maya’s.</p>
        <div className="bgrid">
          <div className="col l" id="cl">
            {SAMPLE_NOTES.filter((n) => n.c === "l").map((n) => (
              <div className="pn" data-t={n.t} key={n.t}>
                <b>{n.b}</b>
                <span>{n.s}</span>
              </div>
            ))}
          </div>
          <div className="sh2" id="sh2" aria-hidden="true">
            <div className="pg" id="pg2">
              <Maya read={false} />
              <div className="grade" id="grade">
                54
              </div>
            </div>
          </div>
          <div className="col r" id="cr">
            {SAMPLE_NOTES.filter((n) => n.c === "r").map((n) => (
              <div className="pn" data-t={n.t} key={n.t}>
                <b>{n.b}</b>
                <span>{n.s}</span>
              </div>
            ))}
          </div>
        </div>
        <ol className="list pn" id="list">
          {SAMPLE_NOTES.map((n) => (
            <li key={n.t}>
              <b>{n.b}</b>
              <span>{n.s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="facts wrap">
        <div className="rise"><b>Free. No account.</b><span>No card, no email. The scan is the whole thing, not a teaser.</span></div>
        <div className="rise"><b>Same file, same score.</b><span>The checks are code, not AI, so the answer doesn’t change if you scan twice.</span></div>
        <div className="rise"><b>We don’t keep your file.</b><span>We read it and discard it. Save the result only if you want to come back to it.</span></div>
      </section>

      <section className="qa wrap" aria-labelledby="ac-faq">
        <h2 className="h2" id="ac-faq">Straight answers.</h2>
        <dl>
          {ATS_FAQS.map((f) => (
            <div key={f.question}>
              <dt>{f.question}</dt>
              <dd>{f.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- component */

export function Ats() {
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
  const [y, setY] = useState(0);
  const [xh, setXh] = useState(780);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [late, setLate] = useState(false);
  const [dragging, setDragging] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef(0);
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

  /* ---- the landing's motion: the glass down Maya's page, the pen on the sample */
  const ref = useKit(
    (kit, root) => {
      if (stage !== "upload") return;
      const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
      const pg = $("pg"), sh = $("sh"), lens = $("lens"), pg2 = $("pg2"), sh2 = $("sh2");
      const xr = pg.querySelector<HTMLElement>(".x")!;
      let S = 1, man = false, lastP = 0, wasLate = false;
      function fit() {
        const narrow = window.innerWidth < 1000, vh = window.innerHeight;
        S = narrow ? Math.min((window.innerWidth - 44) / 640, (vh * 0.56) / 828) : Math.min(0.86, (vh - 200) / 828);
        pg.style.transform = `scale(${S})`;
        sh.style.width = `${640 * S}px`;
        sh.style.height = `${828 * S}px`;
        const s2 = narrow ? Math.min((window.innerWidth - 44) / 640, 0.62) : 0.62;
        pg2.style.transform = `scale(${s2})`;
        sh2.style.width = `${640 * s2}px`;
        sh2.style.height = `${828 * s2}px`;
      }
      function lensAt(x: number, yy: number) {
        // in page units
        x = clamp(x, 60, 580);
        yy = clamp(yy, 60, 770);
        xr.style.setProperty("--lx", `${x}px`);
        xr.style.setProperty("--ly", `${yy}px`);
        xr.style.setProperty("--r", `${120 / S}px`);
        lens.style.transform = `translate(${x * S}px,${yy * S}px)`;
      }
      function notes() {
        if (window.innerWidth < 1000) return;
        ["cl", "cr"].forEach((c) => {
          const box = $(c).getBoundingClientRect();
          let last = 0;
          $(c).querySelectorAll<HTMLElement>(".pn").forEach((n) => {
            const t = pg2.querySelector(`[data-t="${n.dataset.t}"]`)!.getBoundingClientRect();
            const yy = Math.max(t.top - box.top - 10, last);
            n.style.top = `${yy}px`;
            last = yy + n.offsetHeight + 18;
          });
        });
      }
      kit.fit(() => {
        fit();
        notes();
      });
      fit();
      lensAt(320, 110);

      kit.scene($("gl"), 2.2, (p) => {
        const l = p >= 0.95;
        if (l !== wasLate) { wasLate = l; setLate(l); }
        if (man && Math.abs(p - lastP) < 0.04) return;
        man = false;
        lastP = p;
        // down the page in a slow S, the way an eye reads
        lensAt(320 + Math.sin(p * Math.PI * 2.2) * 170, 110 + io(p) * 620);
      });

      // the glass follows the pointer: anywhere on a mouse, from the glass on touch
      const down = (e: PointerEvent) => {
        const r = sh.getBoundingClientRect();
        const move = (ev: PointerEvent) => {
          man = true;
          lensAt((ev.clientX - r.left) / S, (ev.clientY - r.top) / S);
        };
        if (e.pointerType !== "mouse") {
          const lr = lens.getBoundingClientRect();
          if (Math.hypot(e.clientX - (lr.left + lr.width / 2), e.clientY - (lr.top + lr.height / 2)) > 130) return;
        }
        e.preventDefault();
        move(e);
        sh.setPointerCapture(e.pointerId);
        const up = () => {
          sh.removeEventListener("pointermove", move);
          sh.removeEventListener("pointerup", up);
        };
        sh.addEventListener("pointermove", move);
        sh.addEventListener("pointerup", up);
      };
      sh.addEventListener("pointerdown", down);

      root.querySelectorAll<HTMLElement>(".col .pn").forEach((n, i) => {
        const l = n.parentElement!.id === "cl", t = pg2.querySelector(`[data-t="${n.dataset.t}"]`)!;
        const b = n.querySelector("b")!;
        kit.mark(b, "arrow", { to: t, tx: l ? -6 : t.getBoundingClientRect().width + 6, fx: l ? b.offsetWidth + 8 : -8, bend: l ? -0.14 : 0.14, at: 0.8, delay: i * 0.25 });
      });
      kit.mark($("grade"), "circle", { pad: 6, padY: 4, w: 3, at: 0.7 });
      return () => sh.removeEventListener("pointerdown", down);
    },
    [stage]
  );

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

  const run = useCallback(
    async (name: string, getText: () => Promise<string>) => {
      stop();
      setError(null);
      setFileName(name);
      setResult(null);
      setText("");
      setChecksOn(0);
      setView("notes");
      setY(0);
      setStage("scanning");
      window.scrollTo({ top: 0, behavior: "auto" });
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
        timers.current.push(
          setTimeout(() => {
            setChecksOn(19);
            setStage("result");
          }, total + 350)
        );
      } catch (e) {
        track("scan_failed", { source: "ats_check" });
        setStage("upload");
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
      if (!r.ok || !data.text)
        throw new Error(data.error || "We couldn't pull text out of that file. Scanned images can't be read; try exporting it again as a PDF or DOCX.");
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

  /* ---- a file dropped anywhere on the page */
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
    setStage("upload");
    setResult(null);
    setText("");
    setError(null);
    window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
  };

  const score = result?.overallScore ?? 0;
  const price = `$${PRICING.SINGLE.price}`;
  const passed = allChecks.length - failed.length;
  const pick = () => input.current?.click();

  /* ---- the pill */
  let pill;
  if (stage === "upload") {
    pill = (
      <>
        {error ? (
          <span className="tx swap" key="err">
            <b>That didn’t work.</b>
            <small className="ac-err" role="alert">{error}</small>
          </span>
        ) : late ? (
          <PillText k="b" b="Drop your resume anywhere." s="PDF or Word. Free, no account." />
        ) : (
          <PillText k="a" b="Maya’s resume, under the glass." s="She’s an example. Yours takes about ten seconds." />
        )}
        <button type="button" className="btn" onClick={pick}>
          Choose a file
        </button>
      </>
    );
  } else if (stage === "scanning") {
    pill = (
      <>
        <span className="tx" aria-live="polite">
          <b>Reading your resume.</b>
          <small>A few seconds.</small>
        </span>
        {result && (
          <button
            type="button"
            className="btn two"
            onClick={() => {
              stop();
              setChecksOn(19);
              setStage("result");
            }}
          >
            Skip
          </button>
        )}
      </>
    );
  } else if (view === "fix") {
    pill = (
      <div className="fixp">
        <p>
          <b>We rebuild it as one clean column</b> with standard headings and plain bullets, keep every fact you wrote, and score it again.
        </p>
        <div className="row2">
          <small>1 credit. Credits never expire.</small>
          {user ? (
            <button type="button" className="btn two" onClick={() => setView("notes")}>
              Not now
            </button>
          ) : (
            <button type="button" className="btn two" onClick={() => handOff(`${ROUTES.PUBLIC.ATS_CHECK}?restore=1`)}>
              Save the scan, free
            </button>
          )}
          <button type="button" className="btn" onClick={() => handOff(OPTIMIZER_HANDOFF)}>
            Fix it · {price}
          </button>
        </div>
      </div>
    );
  } else {
    pill = (
      <>
        <span className="tx">
          <b>
            {score}.
            <span className="ac-long">
              {failed.length ? ` ${WORDS[failed.length] ?? failed.length} ${failed.length === 1 ? "thing" : "things"} to fix.` : " Every check passes."}
            </span>
          </b>
          <small>{view === "all" ? "All 19 checks are free." : user ? "Or scan another file." : "Or save the scan, free."}</small>
        </span>
        <button type="button" className="btn two" onClick={() => setView(view === "all" ? "notes" : "all")}>
          {view === "all" ? "Notes" : "All 19"}
        </button>
        {failed.length > 0 && (
          <button type="button" className="btn" onClick={() => setView("fix")}>
            Fix it for me <span className="ac-price">{price}</span>
          </button>
        )}
      </>
    );
  }

  const glass = stage === "scanning";
  const sheetStyle = { "--y": `${glass ? y : 100}%`, "--yn": glass ? y : 100, "--xh": `${xh}px` } as CSSProperties;

  return (
    <AtsRoot current="" rootRef={ref} drop={drop} pill={pill} className={dragging ? "over" : ""}>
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
      {stage === "upload" ? (
        <Landing onPick={pick} onMaya={() => run(MAYA_FILE, async () => BEFORE_TEXT)} error={error} />
      ) : (
        <Root>
          <div ref={res} className={`ac-res ${stage}`}>
            <div className="lft">
              <span className="fname">
                <i aria-hidden="true" />
                {fileName}
              </span>
              {stage === "scanning" ? (
                <>
                  <div className="verd">
                    <h1>Reading it…</h1>
                  </div>
                  <div className="cnt" aria-live="polite">
                    <span className="n">{checksOn}</span>
                    <span className="of">of 19 checks</span>
                    {(() => {
                      const c = checksOn > 0 ? allChecks[checksOn - 1] : null;
                      return (
                        <span className={`now ${c && !c.passed ? "x" : ""}`}>
                          {c ? `${c.name}${c.passed ? "" : ", costs points"}` : text ? "" : "Pulling the text out of your file"}
                        </span>
                      );
                    })()}
                  </div>
                </>
              ) : (
                <>
                  <div className="verd">
                    <h1 ref={verdictRef} tabIndex={-1}>
                      {verdict(score)}
                    </h1>
                    <p>
                      {view === "all" ? (
                        <>
                          <b>{passed} of 19 pass.</b> Every check, with what it’s worth.
                        </>
                      ) : failed.length === 0 ? (
                        <>
                          <b>Every one of the 19 checks passes.</b> See them all, with their points.
                        </>
                      ) : (
                        <>
                          <b>
                            {WORDS[failed.length]} {failed.length === 1 ? "thing it trips on" : "things it trips on"},
                          </b>{" "}
                          each tied to its line where there is one.
                        </>
                      )}
                    </p>
                    <button type="button" className="ac-again" onClick={reset}>
                      Scan another file
                    </button>
                  </div>
                  {view === "all" ? (
                    <div className="c19">
                      {cats.map((g) => (
                        <div key={g.key}>
                          <h2>
                            {g.name}
                            <span>
                              {g.earned} / {g.max}
                            </span>
                          </h2>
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
                            <b>
                              {n.title}
                              <small>−{n.points}</small>
                            </b>
                            {n.body}
                          </div>
                        ))}
                      </div>
                      {notes.some((n) => n.at < 0) && (
                        <ul className="rnl">
                          {notes
                            .filter((n) => n.at < 0)
                            .map((n) => (
                              <li key={n.id}>
                                <b>
                                  {n.title}
                                  <small>−{n.points}</small>
                                </b>{" "}
                                {n.body}
                              </li>
                            ))}
                        </ul>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
            <div className="ac-stage">
              <div ref={xs} className={`ac-sheet own ${stage}`} style={sheetStyle}>
                <div className="lay text">
                  <UserText lines={lines} notes={stage === "result" ? notes : []} />
                </div>
                {stage === "scanning" && !text && (
                  <div className="ac-wait" aria-hidden="true">
                    <i style={{ width: "40%" }} />
                    <i style={{ width: "72%" }} />
                    <i style={{ width: "64%" }} />
                    <i style={{ width: "80%" }} />
                    <i style={{ width: "52%" }} />
                  </div>
                )}
                {glass && (
                  <div className="lens" aria-hidden="true">
                    <div className="lzc">
                      <UserText lines={lines} notes={[]} />
                    </div>
                  </div>
                )}
                {stage === "result" && <Grade value={score} />}
              </div>
            </div>
            <svg className="threads" aria-hidden="true">
              {threads.map((t, i) => (
                <g key={i}>
                  <path className="draw" pathLength={1} d={t.d} />
                  <circle cx={t.cx} cy={t.cy} r={2.2} />
                </g>
              ))}
            </svg>
          </div>
        </Root>
      )}
      <Foot />
    </AtsRoot>
  );
}
