"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { failedChecks } from "@/lib/ats/annotate";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import type { GeneratedCV } from "@/types/cv";
import type { Asks } from "@/lib/match/asks";
import { Shell } from "./Shell";
import { Band, CvDoc, Grade, LetterDoc, PASS, PlainDoc, Sheet, shortDate } from "./Paper";
import { jobLabel, stillMissing, type MissingSkill } from "./jobData";
import { FIXED_SUFFIX } from "@/lib/match/resumeText";

/* The dashboard is a desk. Your resume lies on it, graded in the corner. Every job is a
   stack of your pages for it, banded with the company's name. A missing page is a dashed
   outline. One sentence says where you stand; one pill takes a job posting. */

export interface Resume {
  title: string;
  date: string;
  fixed: boolean;
  grade: number | null;
  notes: number;
  cv?: GeneratedCV;
  text?: string;
}

export interface Stack {
  id: string;
  company: string;
  role: string;
  fit: number;
  tailored: number | null;
  cv: GeneratedCV | null;
  letter: string | null;
  unanswered: number | null;
  missing: string[];
}

/** The resume on the desk and the user's jobs, newest first. `all` loads every job, not just the last six. */
export function useDesk(all = false) {
  const { user } = useAuth();
  const [state, setState] = useState<{ loading: boolean; resume: Resume | null; stacks: Stack[]; total: number }>({ loading: true, resume: null, stacks: [], total: 0 });

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const [docs, fixed, reports, letters] = await Promise.all([
        supabase.from("documents").select("id, title, text, ats_score, ats_breakdown, created_at, ats_checked_at").eq("user_id", user.id).eq("type", "cv").not("title", "like", `%${FIXED_SUFFIX}`).order("created_at", { ascending: false }).limit(1),
        supabase.from("optimized_cvs").select("id, title, text, after_score, created_at").eq("user_id", user.id).eq("source", "ats-optimizer").order("created_at", { ascending: false }).limit(1),
        supabase
          .from("reports")
          .select("id, job_ids, fit_score, pro, generated_cv, optimized_score, created_at, asks:score_breakdown->asks, missing:score_breakdown->components->hardSkills->missingSkills", { count: "exact" })
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(all ? 200 : 6),
        supabase.from("cover_letters").select("report_id, content, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);

      const doc = docs.data?.[0];
      const fx = fixed.data?.[0];
      let resume: Resume | null = null;
      const fixedCv = (() => {
        try {
          return fx ? (JSON.parse(fx.text) as GeneratedCV) : null;
        } catch {
          return null;
        }
      })();
      if (fx && fixedCv && (!doc || new Date(fx.created_at) >= new Date(doc.created_at))) {
        resume = { title: doc?.title || fx.title || "Your resume", date: fx.created_at, fixed: true, grade: fx.after_score ?? null, notes: 0, cv: fixedCv };
      } else if (doc) {
        const breakdown = doc.ats_breakdown as { categories?: Record<string, { checks?: [] }> } | null;
        resume = {
          title: doc.title || "Your resume",
          date: doc.ats_checked_at || doc.created_at,
          fixed: false,
          grade: doc.ats_score ?? null,
          notes: breakdown?.categories ? failedChecks(breakdown.categories).length : 0,
          text: doc.text || "",
        };
      }

      const rows = reports.data || [];
      const jobIds = [...new Set(rows.map((r) => (r.job_ids as string[])?.[0]).filter(Boolean))];
      const { data: jobs } = jobIds.length ? await supabase.from("documents").select("id, title").in("id", jobIds) : { data: [] as { id: string; title: string }[] };
      const titleOf = new Map((jobs || []).map((j) => [j.id, j.title as string]));
      const letterOf = new Map<string, string>();
      (letters.data || []).forEach((l) => l.report_id && !letterOf.has(l.report_id) && letterOf.set(l.report_id, l.content));

      const stacks: Stack[] = rows.map((r) => {
        const asks = r.asks as Asks | null;
        const cv = (r.generated_cv as GeneratedCV | null) || null;
        const { company, role } = jobLabel(asks, titleOf.get((r.job_ids as string[])?.[0]) || "");
        return {
          id: r.id,
          company,
          role,
          fit: r.fit_score ?? 0,
          tailored: cv ? (r.optimized_score ?? null) : null,
          cv,
          letter: letterOf.get(r.id) || null,
          unanswered: asks?.version === 3 ? asks.asks.filter((a) => !a.answer && !a.unverified).length : null,
          missing: cv ? stillMissing(r.missing as MissingSkill[] | null, cv, asks) : [],
        };
      });

      setState({ loading: false, resume, stacks, total: reports.count ?? stacks.length });
    })();
  }, [user, all]);

  return state;
}

function Headline({ resume, stacks }: { resume: Resume | null; stacks: Stack[] }) {
  if (!resume)
    return (
      <h1 className="dk-say">
        Start with your resume. <em>The scan is free.</em>
      </h1>
    );
  const g = resume.grade;
  const lead =
    g === null ? (
      <>Your resume is on the desk.</>
    ) : g >= PASS ? (
      <>
        <span className="dk-green">{g}</span>, ready to send.
      </>
    ) : (
      <>
        Your resume reads <span className="dk-red">{g}</span>.
      </>
    );
  const waiting = stacks.find((s) => s.cv && !s.letter);
  const untailored = stacks.find((s) => !s.cv);
  const next =
    g !== null && g < PASS && !resume.fixed
      ? `${resume.notes || "A few"} note${resume.notes === 1 ? "" : "s"} on it to fix first.`
      : !stacks.length
        ? "Paste a job to see how you read to them."
        : waiting
          ? `${waiting.company || waiting.role} is waiting for a letter.`
          : untailored
            ? `${untailored.company || untailored.role} could use a tailored resume.`
            : "Every job has its resume and letter.";
  return (
    <h1 className="dk-say">
      {lead} <em>{next}</em>
    </h1>
  );
}

/** Takes a job posting. `idle` replaces the closed pane; the "rj:paste" event opens it. */
export function Pill({ resume, idle, jobFirst }: { resume: Resume | null; idle?: ReactNode; jobFirst?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  // On Jobs a posting can come first: it is kept until the resume arrives.
  const canMatch = resume ? resume.fixed || resume.grade === null || resume.grade >= PASS : !!jobFirst;

  // ⌘V anywhere on the desk opens the pill with the posting in it.
  useEffect(() => {
    if (!canMatch) return;
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      const pasted = e.clipboardData?.getData("text") || "";
      if (!pasted.trim()) return;
      e.preventDefault();
      setText(pasted.trim());
      setError("");
      setOpen(true);
    };
    const onOpen = () => setOpen(true);
    document.addEventListener("paste", onPaste);
    window.addEventListener("rj:paste", onOpen);
    return () => {
      document.removeEventListener("paste", onPaste);
      window.removeEventListener("rj:paste", onOpen);
    };
  }, [canMatch]);

  useEffect(() => {
    if (open) area.current?.focus();
  }, [open]);

  const firstLine = text.split("\n").map((l) => l.trim()).find((l) => l.length > 2) || "";

  const match = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/jobs/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.waiting && data.jobId) {
        track("job_kept", {});
        router.push(`/jobs/wait/${data.jobId}`);
        return;
      }
      if (!res.ok || !data.reportId) throw new Error(data.error || "We couldn't match that. Try again.");
      track("job_matched", { score: data.fitScore });
      router.push(`/jobs/${data.reportId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't match that. Try again.");
      setBusy(false);
    }
  }, [text, router]);

  if (!resume && !jobFirst)
    return (
      <div className="dk-pill">
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Start with your resume.</b>
            <small className="dk-hideP">We read it the way an ATS does. Free.</small>
          </span>
          <Link className="dk-btn" href={ROUTES.APP.ATS_OPTIMIZER}>
            Add your resume
          </Link>
        </div>
      </div>
    );

  if (!canMatch && resume)
    return (
      <div className="dk-pill">
        <div className="dk-pane">
          <span className="dk-tx">
            <b>
              {resume.notes ? `${resume.notes} note${resume.notes === 1 ? "" : "s"}` : "A few notes"} on your resume.
            </b>
            <small>Fixing uses 1 credit.</small>
          </span>
          <Link className="dk-btn" href={ROUTES.APP.ATS_OPTIMIZER}>
            Fix my resume
          </Link>
        </div>
      </div>
    );

  if (!open && idle) return <div className="dk-pill">{idle}</div>;

  if (!open)
    return (
      <div className="dk-pill">
        <div className="dk-pane">
          <button type="button" className="dk-field" onClick={() => setOpen(true)}>
            Paste a job posting
          </button>
          <span className="dk-kbd" aria-hidden="true">
            ⌘V
          </span>
          <button type="button" className="dk-btn dk-off" onClick={() => setOpen(true)} aria-label="Paste a job posting to match">
            Match
          </button>
        </div>
      </div>
    );

  return (
    <div className="dk-pill dk-open">
      <div className="dk-paste">
        <label className="dk-sr" htmlFor="dk-posting">
          Job posting
        </label>
        <textarea
          id="dk-posting"
          ref={area}
          value={text}
          placeholder="Paste the whole posting: the role, what you'll do, what they ask for."
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) setOpen(false);
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && text.trim().length >= 120 && !busy) match();
          }}
          disabled={busy}
        />
        <div className="dk-foot">
          {error ? (
            <span className="dk-err" role="alert">
              {error}
            </span>
          ) : busy ? (
            <span className="dk-dots" aria-live="polite">
              Reading it against your resume
            </span>
          ) : (
            <span>{firstLine ? <><b>{firstLine.slice(0, 60)}</b> · free to match</> : "Matching is free."}</span>
          )}
          <button type="button" className="dk-x" onClick={() => setOpen(false)} disabled={busy} aria-label="Close">
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </button>
          <button type="button" className="dk-btn" onClick={match} disabled={busy || text.trim().length < 120}>
            {busy ? "Matching" : "Match it"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StackCard({ s }: { s: Stack }) {
  const href = `/jobs/${s.id}${s.cv && !s.letter ? "?p=letter" : ""}`;
  const grade = s.cv ? s.tailored : s.fit;
  return (
    <Link className="dk-stack" href={href} aria-label={`${s.company || s.role}${s.role && s.company ? `, ${s.role}` : ""}`}>
      <div className="dk-pile">
        {s.cv ? (
          <>
            {s.letter ? (
              <Sheet className="dk-under dk-u1">
                <LetterDoc content={s.letter} name={s.cv.contact?.name} />
              </Sheet>
            ) : (
              <div className="dk-slot dk-under dk-u1" />
            )}
            <Sheet>
              <CvDoc cv={s.cv} />
            </Sheet>
          </>
        ) : (
          <div className="dk-slot dk-top">
            <div>
              <b>Tailor it</b>
              <span>1 credit</span>
            </div>
          </div>
        )}
        <Grade value={grade} size="sm" />
        <Band company={s.company} role={s.role} />
      </div>
      <div className="dk-cap">
        {s.cv ? (
          <>
            <span>{s.letter ? "Tailored · letter written" : "Tailored"}</span>
            {s.missing.length > 0 && <span className="dk-pen">{s.missing[0]} still missing</span>}
            {!s.letter && <span className="dk-pencil">Write the letter</span>}
          </>
        ) : (
          <>
            <span>{s.unanswered ? `Matched, ${s.unanswered} ask${s.unanswered === 1 ? "" : "s"} unanswered` : "Matched"}</span>
            <span className="dk-pencil">Tailor your resume</span>
          </>
        )}
      </div>
    </Link>
  );
}

export function Desk() {
  const { loading, resume, stacks, total } = useDesk();

  return (
    <Shell current="desk" pill={loading ? null : <Pill resume={resume} />}>
      <div className="dk-inner" aria-busy={loading}>
        {!loading && <Headline resume={resume} stacks={stacks} />}
        {!loading && (
          <div className="dk-table">
            <section aria-label="Your resume">
              <div className="dk-lbl">
                <span>Your resume</span>
                {resume && <Link href={ROUTES.APP.CV}>All resumes</Link>}
              </div>
              <div className="dk-mineRow">
                {resume ? (
                  <Link className="dk-mine" href={ROUTES.APP.ATS_OPTIMIZER} aria-label={`${resume.title}, ${resume.grade ?? "not graded"}`}>
                    {resume.grade !== null && <Grade value={resume.grade} />}
                    <Sheet>{resume.cv ? <CvDoc cv={resume.cv} /> : <PlainDoc text={resume.text || ""} />}</Sheet>
                  </Link>
                ) : (
                  <Link className="dk-mine" href={ROUTES.APP.ATS_OPTIMIZER}>
                    <div className="dk-slot">
                      <div>
                        <b>Your resume goes here</b>
                        <span>PDF or Word</span>
                      </div>
                    </div>
                  </Link>
                )}
                <div className="dk-cap">
                  {resume ? (
                    <>
                      <b>{resume.title}</b>
                      {resume.fixed ? (
                        <span>Fixed {shortDate(resume.date)}</span>
                      ) : resume.grade === null ? (
                        <span>Not scanned yet</span>
                      ) : (
                        <>
                          {resume.grade < PASS && resume.notes > 0 && (
                            <span className="dk-pen">
                              {resume.notes} note{resume.notes === 1 ? "" : "s"}
                            </span>
                          )}
                          <span>Scanned {shortDate(resume.date)}</span>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <b>Nothing here yet</b>
                      <span>We read it the way an ATS does and mark what it trips on.</span>
                    </>
                  )}
                </div>
              </div>
            </section>

            <section className="dk-jobs" aria-label="Jobs">
              <div className="dk-lbl">
                <span>Jobs</span>
                {total > stacks.length && <Link href={ROUTES.APP.JOBS}>All {total} jobs</Link>}
              </div>
              {stacks.length ? (
                <div className="dk-stacks">
                  {stacks.map((s) => (
                    <StackCard key={s.id} s={s} />
                  ))}
                </div>
              ) : (
                <div className="dk-stacks" style={{ gridTemplateColumns: "216px" }}>
                  <div className="dk-stack dk-ghost">
                    <div className="dk-pile">
                      <div className="dk-slot">
                        <div>
                          <b>Your jobs stack here</b>
                          <span>Each job, with your resume and letter for it.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </Shell>
  );
}
