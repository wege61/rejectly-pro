"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { annotate, failedChecks, markAnswers, pencilNotes, type PencilNote } from "@/lib/ats/annotate";
import type { CheckResult } from "@/lib/ats/deterministicScoring";
import type { GeneratedCV } from "@/types/cv";
import { INK, contactLine, cvBlocks, ruleColor } from "@/lib/pdf/cvLayout";
import { startCheckout, type PlanId } from "@/lib/checkout";
import { track } from "@/lib/analytics";
import { PRICING } from "@/lib/constants";
import { PaperFonts, Root, s } from "./PaperFix.styles";

/*
 * The money path of the ATS optimizer, as one sheet of paper.
 * graded → (pay) → fill → working → done. The resume is shown the way the ATS reads
 * it, with each failed check written in the margin next to its line. Nothing here is
 * simulated: the score and points come from the deterministic scorer, the rewrite and
 * the new score from /api/ats/optimize.
 */

type Step = "graded" | "pay" | "fill" | "working" | "done";

interface Blank {
  line: string;
  question: string;
  before: string;
  after: string;
  hint: string;
}

interface Fixed {
  pdfUrl: string;
  afterScore: number;
  contactName?: string;
  cv?: GeneratedCV;
  optimizedAtsResult?: { categories?: Record<string, { checks?: CheckResult[] }> };
}

export interface PaperFixProps {
  fileName: string;
  cvText: string;
  credits: number;
  hasSubscription: boolean;
  creditsLoading: boolean;
  /** Back from Stripe with a successful payment. */
  justPaid: boolean;
  refreshCredits: () => Promise<void>;
  onExit: () => void;
  onFixed?: () => void;
}

// A4 at 96 dpi (794 px) plus a 360 px margin for the notes.
const WIDE_MIN = 794 + 360 + 40;
const NOTE_GAP = 24;
const PLANS: { id: PlanId; price: string; per?: string; what: string; note: string }[] = [
  { id: "single", price: `$${PRICING.SINGLE.price}`, what: "1 credit", note: "This resume" },
  {
    id: "starter",
    price: `$${PRICING.STARTER.price}`,
    what: `${PRICING.STARTER.credits} credits`,
    note: `${Math.round((PRICING.STARTER.price / PRICING.STARTER.credits) * 100)}¢ each`,
  },
  { id: "pro", price: `$${PRICING.PRO.price}`, per: "/mo", what: "Pro", note: "150 runs a month" },
];

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => WORDS[n] ?? String(n);

function Grade({ value, tone, drawKey }: { value: number; tone: "pen" | "wait" | "pass"; drawKey: string }) {
  return (
    <div
      key={drawKey}
      className={`${s.grade} ${s.draw} ${tone === "wait" ? s.gradeWait : tone === "pass" ? s.gradePass : ""}`}
      aria-label={`Score ${value} out of 100`}
    >
      <svg viewBox="0 0 92 74" aria-hidden="true">
        <path d="M58 8 C 30 2, 6 14, 6 38 C 6 60, 34 70, 56 66 C 80 62, 90 44, 84 26 C 79 12, 62 4, 44 6" />
      </svg>
      <b style={value >= 100 ? { transform: "rotate(-4deg) scale(0.78)" } : undefined}>{value}</b>
    </div>
  );
}

/** Places notes next to their targets on the page, pushing apart any that would overlap. */
function useNotePositions(paperRef: React.RefObject<HTMLElement | null>, targets: string[], deps: unknown[]) {
  const [ys, setYs] = useState<number[]>([]);
  useLayoutEffect(() => {
    const paper = paperRef.current;
    if (!paper) return;
    const measure = () => {
      let last = -Infinity;
      const next = targets.map((sel) => {
        const el = paper.querySelector<HTMLElement>(sel);
        let y = el ? el.offsetTop + Math.min(el.offsetHeight, 20) / 2 : 40;
        y = Math.max(y, last + NOTE_GAP);
        last = y;
        return y;
      });
      setYs((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(paper);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets.join("|"), ...deps]);
  return ys;
}

export function PaperFix(props: PaperFixProps) {
  const { fileName, cvText, credits, hasSubscription, creditsLoading, justPaid, refreshCredits, onExit, onFixed } = props;
  const { score, lines, notes } = useMemo(() => annotate(cvText), [cvText]);
  const lost = notes.reduce((sum, n) => sum + n.points, 0);
  const canFix = hasSubscription || credits > 0;

  const [step, setStep] = useState<Step>("graded");
  const [plan, setPlan] = useState<PlanId>("starter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blanks, setBlanks] = useState<Blank[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [fixed, setFixed] = useState<Fixed | null>(null);
  const [shown, setShown] = useState(score);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [wide, setWide] = useState(true);
  const [waitingForCredits, setWaitingForCredits] = useState(justPaid);
  const [slow, setSlow] = useState(false);

  const appRef = useRef<HTMLDivElement>(null);
  const deskRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  // Wide screens write notes in the margin; narrow ones pin them and list them below.
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const ro = new ResizeObserver(() => setWide(desk.clientWidth >= WIDE_MIN));
    ro.observe(desk);
    return () => ro.disconnect();
  }, []);

  // The page sits above the app; the body underneath shouldn't scroll.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Back from Stripe: ask for the credits until the webhook has added them.
  useEffect(() => {
    if (!waitingForCredits || canFix) return;
    let tries = 0;
    void refreshCredits();
    const id = window.setInterval(() => {
      tries += 1;
      void refreshCredits();
      if (tries >= 12) {
        window.clearInterval(id);
        setSlow(true);
      }
    }, 2500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForCredits, canFix]);

  // Then carry on with the fix by itself.
  useEffect(() => {
    if (!waitingForCredits || !canFix || step !== "graded") return;
    setWaitingForCredits(false);
    void goFill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingForCredits, canFix, step]);

  const lineOf = useCallback(
    (b: Blank) => {
      const i = lines.findIndex((l) => l.text.includes(b.line));
      return i === -1 ? lines.findIndex((l) => b.line.includes(l.text)) : i;
    },
    [lines]
  );
  const blankAt = useMemo(() => {
    const map = new Map<number, Blank>();
    for (const b of blanks) {
      const i = lineOf(b);
      if (i !== -1 && !map.has(i)) map.set(i, b);
    }
    return map;
  }, [blanks, lineOf]);

  async function goFill() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/ats/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText }),
      });
      const data = (await res.json().catch(() => ({}))) as { blanks?: Blank[] };
      const found = (data.blanks ?? []).filter((b) => lineOf(b) !== -1);
      setBlanks(found);
      setBusy(false);
      if (found.length === 0) void runFix({});
      else setStep("fill");
    } catch {
      setBusy(false);
      void runFix({});
    }
  }

  function onFixClick() {
    track("fix_clicked", { score, credits, subscribed: hasSubscription });
    if (canFix) void goFill();
    else setStep("pay");
  }

  async function onPay() {
    setBusy(true);
    setError(null);
    try {
      await startCheckout(plan, "/ats-optimizer");
    } catch (e) {
      setBusy(false);
      setError(e instanceof Error ? e.message : "We couldn't open checkout. Please try again.");
    }
  }

  async function runFix(given: Record<string, string>) {
    setStep("working");
    setError(null);
    setProgress(4);
    const metrics: Record<string, string> = {};
    for (const b of blanks) {
      const v = (given[b.line] ?? "").trim();
      if (v) metrics[b.line] = [b.before, v, b.after].filter(Boolean).join(" ");
    }
    const ids = new Set(notes.map((n) => n.id));
    const phases = [
      ids.has("single_column") || ids.has("no_pipes") ? "Folding the columns into one" : "Reading every line",
      ids.has("standard_bullets") || ids.has("bullet_structure") ? "Rewriting lines as bullets" : "Tightening the bullets",
      Object.keys(metrics).length > 0 ? `Adding your ${Object.keys(metrics).length === 1 ? "number" : "numbers"}` : "Keeping only what you wrote",
      "Putting it on one clean page",
      "Scoring it again",
    ];
    setProgressText(phases[0]);
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      setProgressText(phases[Math.min(Math.floor(tick / 5), phases.length - 1)]);
      // Eases towards 92% over about 40 s; the real answer finishes it.
      setProgress((p) => p + (92 - p) * 0.06);
    }, 800);

    try {
      const res = await fetch("/api/ats/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvText,
          atsResult: annotate(cvText).result,
          userProvidedMetrics: Object.keys(metrics).length > 0 ? metrics : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      window.clearInterval(timer);
      if (res.status === 402) {
        await refreshCredits();
        setStep("pay");
        return;
      }
      if (res.status === 429) throw new Error(data?.error || "You've used this month's runs.");
      if (!res.ok || !data?.result?.pdfUrl) throw new Error("That didn't work. Your credit is back.");
      setProgress(100);
      const result = data.result as Fixed;
      track("optimize_completed", { before: score, after: result.afterScore });
      void refreshCredits();
      onFixed?.();
      window.setTimeout(() => {
        setFixed(result);
        setStep("done");
        deskRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }, 350);
    } catch (e) {
      window.clearInterval(timer);
      void refreshCredits();
      setError(e instanceof Error ? e.message : "That didn't work. Your credit is back.");
      setStep("graded");
    }
  }

  // The grade counts up to the new score once the page is rewritten.
  useEffect(() => {
    if (step !== "done" || !fixed) {
      setShown(score);
      return;
    }
    let n = score;
    const target = fixed.afterScore;
    if (target <= n) {
      setShown(target);
      return;
    }
    const id = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= target) window.clearInterval(id);
    }, 28);
    return () => window.clearInterval(id);
  }, [step, fixed, score]);

  // Esc closes the chooser; focus moves into it when it opens.
  useEffect(() => {
    if (step !== "pay") return;
    pillRef.current?.querySelector<HTMLElement>("input:checked")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setStep("graded");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, busy]);

  async function download() {
    if (!fixed?.pdfUrl) return;
    try {
      const blob = await (await fetch(fixed.pdfUrl)).blob();
      const url = URL.createObjectURL(blob);
      const clean = (fixed.contactName || "Resume")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/ı/g, "i")
        .replace(/İ/g, "I")
        .trim()
        .replace(/\s+/g, "_")
        .replace(/[^a-zA-Z0-9_]/g, "");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${clean || "Resume"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      track("resume_downloaded", { score: fixed.afterScore });
    } catch {
      window.open(fixed.pdfUrl, "_blank", "noopener");
    }
  }

  /* ----- what's on the page ----- */
  const after = step === "done" && fixed?.cv ? fixed.cv : null;
  const pencils: PencilNote[] = useMemo(
    () => (fixed ? pencilNotes(failedChecks(fixed.optimizedAtsResult?.categories)) : []),
    [fixed]
  );
  const marked = blanks.flatMap((b) => {
    const v = (answers[b.line] ?? "").trim();
    return v ? [[b.before, v, b.after].filter(Boolean).join(" "), [v, b.after].filter(Boolean).join(" "), v] : [];
  });

  // Everything written in the margin of the original page, in page order.
  const marginItems = useMemo(() => {
    const items: { key: string; line: number; text: string; points?: number; tone: "" | "ask" | "dim" | "gone" }[] = [];
    const asked = new Set<number>();
    notes.forEach((n) => {
      const blank = step === "fill" ? blankAt.get(n.line) : undefined;
      const asks = Boolean(blank) && !asked.has(n.line);
      if (asks) asked.add(n.line);
      items.push({
        key: n.id,
        line: n.line,
        text: asks ? blank!.question : n.text,
        points: asks ? undefined : n.points,
        tone: step === "working" ? "gone" : step === "fill" ? (asks ? "ask" : "dim") : "",
      });
    });
    if (step === "fill") {
      blankAt.forEach((b, line) => {
        if (!asked.has(line)) items.push({ key: `ask-${line}`, line, text: b.question, tone: "ask" });
      });
    }
    return items.sort((a, b) => a.line - b.line);
  }, [notes, step, blankAt]);
  const redTargets = useMemo(() => marginItems.map((m) => `[data-line="${m.line}"]`), [marginItems]);
  const pencilTargets = useMemo(() => pencils.map((p) => `[data-anchor="${p.anchor}"], [data-anchor="end"]`), [pencils]);
  const redYs = useNotePositions(paperRef, after ? [] : redTargets, [wide, step, blanks.length]);
  const pencilYs = useNotePositions(paperRef, after ? pencilTargets : [], [wide, after]);

  const noteNumber = new Map(notes.map((n, i) => [n, i + 1]));
  const pinsAt = new Map<number, number[]>();
  notes.forEach((n, i) => pinsAt.set(n.line, [...(pinsAt.get(n.line) ?? []), i + 1]));
  const underlined = new Set(notes.map((n) => n.line));

  const gradeTone = step === "working" ? "wait" : after ? (fixed!.afterScore >= 80 ? "pass" : "pen") : "pen";
  const blankCount = blankAt.size;

  return (
    <Root ref={appRef} className={wide ? "" : s.narrow} lang="en" role="dialog" aria-label="Your resume">
      <PaperFonts />
      <header className={s.bar}>
        <button type="button" className={s.back} onClick={onExit}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Back
        </button>
        <span className={s.fname} title={fileName}>
          {fileName.replace(/\.(pdf|docx?)$/i, "")}
          <small>{fileName.match(/\.(pdf|docx?)$/i)?.[0] ?? ""}</small>
        </span>
        <span className={s.credits}>
          {creditsLoading ? "" : hasSubscription ? <b>Pro</b> : (
            <>
              <b>{credits}</b> credit{credits === 1 ? "" : "s"}
            </>
          )}
        </span>
      </header>

      <div ref={deskRef} className={s.desk}>
        <div className={s.sheet}>
          <article ref={paperRef} className={`${s.paper} ${step === "working" ? s.working : ""}`} aria-label={after ? "Your rewritten resume" : "Your resume, as the ATS reads it"}>
            <Grade value={shown} tone={gradeTone} drawKey={after ? "after" : step === "working" ? "wait" : "before"} />
            {step === "working" && <span className={s.beam} aria-hidden="true" />}

            {after ? (
              <AfterPage cv={after} answers={marked} />
            ) : (
              <div className={s.lines}>
                {lines.map((l, i) => {
                  const blank = step === "fill" ? blankAt.get(i) : undefined;
                  const cls = l.kind === "name" ? s.name : l.kind === "heading" ? s.heading : "";
                  return (
                    <div key={i} data-line={i} className={`${s.ln} ${cls}`}>
                      <span className={underlined.has(i) && step !== "working" ? s.mk : undefined}>{l.text}</span>
                      {blank && (
                        <span className={s.blank}>
                          {" "}
                          {blank.before}
                          <input
                            aria-label={blank.question}
                            placeholder={blank.hint}
                            value={answers[blank.line] ?? ""}
                            onChange={(e) => setAnswers((a) => ({ ...a, [blank.line]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void runFix(answers);
                            }}
                            style={{ width: `${Math.max((answers[blank.line] ?? "").length, blank.hint.length, 2) + 3}ch` }}
                          />
                          {blank.after}
                        </span>
                      )}
                      {!wide && pinsAt.has(i) && step !== "working" && step !== "fill" && (
                        <span className={s.pins} aria-hidden="true">
                          {pinsAt.get(i)!.map((n) => (
                            <span key={n} className={s.pin}>
                              {n}
                            </span>
                          ))}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {wide && (
              <div className={s.margin} aria-hidden={after ? undefined : "true"}>
                {!after &&
                  marginItems.map((m, i) => (
                    <span
                      key={m.key}
                      className={`${s.note} ${m.tone === "ask" ? s.noteAsk : m.tone === "dim" ? s.noteDim : m.tone === "gone" ? s.noteGone : ""}`}
                      style={{ top: redYs[i] ?? 0, "--k": i } as CSSProperties}
                    >
                      <span>{m.text}</span>
                      {m.points !== undefined && <em>−{m.points}</em>}
                    </span>
                  ))}
                {after &&
                  pencils.map((p, i) => (
                    <span key={p.id} className={`${s.note} ${s.pencil}`} style={{ top: pencilYs[i] ?? 0, "--k": i } as CSSProperties}>
                      <span>{p.text}</span>
                      <em>+{p.points}</em>
                    </span>
                  ))}
              </div>
            )}
          </article>
        </div>

        {!wide && !after && step !== "working" && (
          <div className={s.list} aria-label="Notes">
            {step === "fill"
              ? [...blankAt.values()].map((b, i) => (
                  <div key={b.line}>
                    <i>{i + 1}</i>
                    <span>{b.question}</span>
                    <em />
                  </div>
                ))
              : notes.map((n) => (
                  <div key={n.id}>
                    <i>{noteNumber.get(n)}</i>
                    <span>{n.text}</span>
                    <em>−{n.points}</em>
                  </div>
                ))}
          </div>
        )}
        {!wide && after && pencils.length > 0 && (
          <div className={`${s.list} ${s.listPencil}`} aria-label="Optional">
            {pencils.map((p) => (
              <div key={p.id}>
                <i>+</i>
                <span>{p.text}</span>
                <em>+{p.points}</em>
              </div>
            ))}
          </div>
        )}
      </div>

      <div ref={pillRef} className={`${s.pill} ${step === "pay" ? s.pillOpen : ""}`}>
        {step === "graded" && (
          <div className={s.pane} key="graded">
            <span className={s.tx} aria-live="polite">
              {error && <span className={s.err}>{error}</span>}
              {waitingForCredits && !canFix ? (
                <>
                  <span className={s.ok}>✓ Payment received.</span>
                  <b>Adding your credits…</b>
                  <small>{slow ? "Taking longer than usual. Check again in a moment." : "This takes a few seconds."}</small>
                </>
              ) : notes.length === 0 ? (
                <>
                  <b>No notes. It reads every line.</b>
                  <small>Nothing here needs fixing.</small>
                </>
              ) : (
                <>
                  <b>
                    {word(notes.length)} note{notes.length === 1 ? "" : "s"}, {lost} point{lost === 1 ? "" : "s"}.
                  </b>
                  <small>
                    {hasSubscription
                      ? "Included in Pro."
                      : credits > 0
                        ? `Uses 1 of your ${credits} credit${credits === 1 ? "" : "s"}.`
                        : "Fixing uses 1 credit."}
                  </small>
                </>
              )}
            </span>
            {waitingForCredits && !canFix ? (
              slow && (
                <button type="button" className={s.btn} onClick={() => void refreshCredits()}>
                  Check again
                </button>
              )
            ) : (
              notes.length > 0 && (
                <button type="button" className={s.btn} onClick={onFixClick} disabled={busy}>
                  {busy ? "One moment…" : error ? "Try again" : "Fix my resume"}
                </button>
              )
            )}
          </div>
        )}

        {step === "pay" && (
          <div className={s.pay} key="pay" role="group" aria-labelledby="pf-pay">
            <div className={s.payHead}>
              <h2 id="pf-pay">Fix your resume</h2>
              <button type="button" className={s.close} onClick={() => setStep("graded")} aria-label="Close" disabled={busy}>
                <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            </div>
            <p>One fix, one credit. Credits never expire.</p>
            <fieldset className={s.plans}>
              <legend className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                Choose a plan
              </legend>
              {PLANS.map((p) => (
                <label key={p.id} className={s.plan}>
                  <input type="radio" name="pf-plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} />
                  <b>
                    {p.price}
                    {p.per && <small>{p.per}</small>}
                  </b>
                  <span>{p.what}</span>
                  <i>{p.note}</i>
                </label>
              ))}
            </fieldset>
            {error && <span className={s.err}>{error}</span>}
            <button type="button" className={s.btn} onClick={onPay} disabled={busy}>
              {busy ? "Opening checkout…" : plan === "pro" ? `Subscribe $${PRICING.PRO.price}/mo` : `Pay ${PLANS.find((p) => p.id === plan)!.price}`}
            </button>
            <p className={s.fine}>Stripe handles the payment. Unused packs: full refund within 14 days.</p>
          </div>
        )}

        {step === "fill" && (
          <div className={s.pane} key="fill">
            <span className={s.tx}>
              <b>
                {word(blankCount)} blank{blankCount === 1 ? "" : "s"} on your page.
              </b>
              <small>
                Fill in what you know.{" "}
                <button type="button" className={s.link} onClick={() => void runFix({})}>
                  Skip
                </button>
              </small>
            </span>
            <button type="button" className={s.btn} onClick={() => void runFix(answers)}>
              Fix it
            </button>
          </div>
        )}

        {step === "working" && (
          <div className={s.pane} key="working" aria-live="polite">
            <div className={s.prog}>
              <b>{progressText}</b>
              <span className={s.track}>
                <i style={{ width: `${progress}%` }} />
              </span>
            </div>
          </div>
        )}

        {step === "done" && fixed && (
          <div className={s.pane} key="done">
            <span className={s.tx}>
              <b>{fixed.afterScore >= 80 ? `${fixed.afterScore}. Ready to send.` : `${fixed.afterScore}. Better, not done.`}</b>
              <small>
                {pencils.length === 0
                  ? "Nothing left to fix."
                  : `${word(pencils.length)} pencil note${pencils.length === 1 ? "" : "s"} left, all optional.`}
              </small>
            </span>
            <a className={`${s.btn} ${s.ghost} ${s.hideNarrow}`} href={fixed.pdfUrl} target="_blank" rel="noopener noreferrer">
              Open
            </a>
            <button type="button" className={s.btn} onClick={download}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 2.5v8M4.5 7L8 10.5 11.5 7M3 13.5h10" />
              </svg>
              PDF
            </button>
          </div>
        )}
      </div>
    </Root>
  );
}

/* ------------------------------------------------------------------ */
/* The rewritten resume, written onto the same page.                   */
/* ------------------------------------------------------------------ */

function Marked({ text, answers }: { text: string; answers: string[] }) {
  return (
    <>
      {markAnswers(text, answers).map((p, i) => (p.mark ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
    </>
  );
}

function AfterPage({ cv, answers }: { cv: GeneratedCV; answers: string[] }) {
  // The same blocks, in the same order and type, as the PDF the user downloads.
  const blocks = cvBlocks(cv);
  const theme = cv.themeColor || INK;
  let i = 0;
  const w = (extra = "") => ({ className: `${s.w} ${extra}`.trim(), style: { "--i": i++ } as CSSProperties });
  const contact = contactLine(cv);
  const anchored = new Set<string>();
  const anchorFor = (section: string) => {
    const a = section === "experience" || section === "projects" || section === "skills" ? section : undefined;
    if (!a || anchored.has(a)) return undefined;
    anchored.add(a);
    return a;
  };
  let afterSummary = false;

  return (
    <div className={s.after} style={{ "--theme": theme, "--rule": ruleColor(theme) } as CSSProperties}>
      {cv.contact?.name && (
        <div {...w(s.name)} data-anchor="top">
          {cv.contact.name}
        </div>
      )}
      {contact && (
        <div {...w(s.contact)} data-anchor="contact">
          {contact}
        </div>
      )}
      <div className={s.divider} />
      {blocks.map((b, k) => {
        const last = k === blocks.length - 1 ? { "data-anchor": "end" } : {};
        switch (b.kind) {
          case "heading":
            afterSummary = b.section === "summary";
            return (
              <div key={k} {...w(s.dh)} data-anchor={anchorFor(b.section)} {...last}>
                {b.text}
              </div>
            );
          case "paragraph": {
            const summary = afterSummary;
            afterSummary = false;
            return (
              <div key={k} {...w(`${s.para} ${summary ? s.summary : ""}`)} {...last}>
                <Marked text={b.text} answers={answers} />
              </div>
            );
          }
          case "row":
            return (
              <div key={k} {...w(s.row)} {...last}>
                <b>{b.left}</b>
                {b.right && <span>{b.right}</span>}
              </div>
            );
          case "sub":
            return (
              <div key={k} {...w(`${s.sub} ${b.bold ? s.bold : ""}`)} {...last}>
                {b.text}
              </div>
            );
          case "details":
            return (
              <div key={k} {...w(s.details)} {...last}>
                {b.text}
              </div>
            );
          case "bullets":
            return (
              <ul key={k} {...last}>
                {b.items.map((t, j) => (
                  <li key={j} {...w()}>
                    <Marked text={t} answers={answers} />
                  </li>
                ))}
              </ul>
            );
          case "entryEnd":
            return <div key={k} className={`pf-gap-${b.gap}`} aria-hidden="true" {...last} />;
        }
      })}
    </div>
  );
}
