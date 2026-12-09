"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { postingAsks } from "@/lib/match/postingAsks";
import { Shell } from "./Shell";
import { Band } from "./Paper";
import { jobLabel } from "./jobData";

/* A posting pasted before there was a resume. It is kept: their asks are set out, unmarked,
   each with a dashed gap where your resume will answer. The resume is the next step: drop it
   anywhere on the page, or choose it. It's read, and the match starts by itself. */

const CIRCLE = "M58 8 C 30 2, 6 14, 6 38 C 6 60, 34 70, 56 66 C 80 62, 90 44, 84 26 C 79 12, 62 4, 44 6";
const TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export function WaitPage({ jobId }: { jobId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [job, setJob] = useState<{ title: string; text: string } | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const match = useCallback(
    async (cvId?: string) => {
      setBusy("Reading it against your resume");
      setError("");
      const res = await fetch("/api/jobs/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId, cvId }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.reportId) {
        track("job_matched", { score: data.fitScore });
        router.replace(`/jobs/${data.reportId}`);
        return;
      }
      setBusy("");
      setError(data.error || "We couldn't match that. Try again.");
    },
    [jobId, router]
  );

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const [{ data: doc }, { count }] = await Promise.all([
        supabase.from("documents").select("title, text").eq("id", jobId).eq("user_id", user.id).eq("type", "job").maybeSingle(),
        supabase.from("documents").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("type", "cv"),
      ]);
      if (!doc) return setMissing(true);
      setJob({ title: doc.title || "", text: doc.text || "" });
      // The resume arrived some other way (the desk, another tab): match now.
      if (count) match();
    })();
  }, [user, jobId, match]);

  const add = useCallback(
    async (file: File | undefined) => {
      if (!file || busy) return;
      if (!TYPES.includes(file.type)) return setError("That isn't a PDF or Word file.");
      if (file.size > 5 * 1024 * 1024) return setError("That file is over 5 MB.");
      setBusy("Reading your resume");
      setError("");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/cv/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.document?.id) {
        setBusy("");
        return setError(data.error || "We couldn't read that file. Try another.");
      }
      track("resume_added", { from: "job" });
      match(data.document.id);
    },
    [busy, match]
  );

  // The whole page takes the file.
  useEffect(() => {
    const files = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    const enter = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth.current++;
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (!files(e)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setOver(false);
    };
    const overIt = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      add(e.dataTransfer?.files?.[0]);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", overIt);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", overIt);
      window.removeEventListener("drop", drop);
    };
  }, [add]);

  const asks = useMemo(() => (job ? postingAsks(job.text).slice(0, 10) : []), [job]);
  const groups = useMemo(() => {
    const out: { name: string; asks: string[] }[] = [];
    asks.forEach((a) => {
      const last = out[out.length - 1];
      if (last && last.name === a.group) last.asks.push(a.ask);
      else out.push({ name: a.group, asks: [a.ask] });
    });
    return out;
  }, [asks]);

  if (missing)
    return (
      <Shell current="jobs" title="Not found">
        <div className="dk-inner">
          <h1 className="dk-say">
            This job isn&apos;t on your desk. <em>It may have been deleted.</em>
          </h1>
        </div>
      </Shell>
    );

  const { company, role } = jobLabel(null, job?.title || "");
  const name = company || role || "this job";

  const pill = (
    <div className="dk-pill">
      <div className="dk-pane">
        <span className="dk-tx" aria-live="polite">
          {busy ? (
            <>
              <b className="dk-dots">{busy}</b>
              <small className="dk-hideP">Then we mark their asks with it.</small>
            </>
          ) : error ? (
            <>
              <b className="dk-err">{error}</b>
              <small className="dk-hideP">PDF or Word, up to 5 MB.</small>
            </>
          ) : (
            <>
              <b>Now your resume, to mark their words.</b>
              <small className="dk-hideP">Drop it anywhere. PDF or Word. Free.</small>
            </>
          )}
        </span>
        {!busy && (
          <button type="button" className="dk-btn" onClick={() => input.current?.click()}>
            Choose a file
          </button>
        )}
        <input ref={input} type="file" accept=".pdf,.docx" hidden onChange={(e) => add(e.target.files?.[0])} />
      </div>
      {busy && <div className="dk-progress" aria-hidden="true" />}
    </div>
  );

  return (
    <Shell current="jobs" title={name} className="dk-jobdesk" pill={job ? pill : null}>
      {job && (
        <section className="dk-asks dk-waiting">
          <header className="dk-jobhead">
            <div>
              <Band company={company} role={company ? role : ""} big />
              <p className="dk-lede">Their asks, in their words. Add your resume and we&apos;ll mark the ones it answers.</p>
            </div>
            <div className="dk-mine-slots" aria-label="Your resume and letter for this job, not made yet">
              <span className="dk-mini dk-next">
                <i />
                Resume
              </span>
              <span className="dk-mini">
                <i />
                Letter
              </span>
              <div className="dk-grade dk-empty" aria-hidden="true">
                <svg viewBox="0 0 92 74">
                  <path d={CIRCLE} />
                </svg>
              </div>
            </div>
          </header>
          {groups.length >= 1 && asks.length >= 3 ? (
            groups.map((g, i) => (
              <div key={i}>
                {g.name && <div className="dk-grp">{g.name}</div>}
                {g.asks.map((a, j) => (
                  <div className="dk-ask" key={j}>
                    <q>{a}</q>
                    <div className="dk-gapline" aria-hidden="true" />
                  </div>
                ))}
              </div>
            ))
          ) : (
            <div className="dk-posting">{job.text}</div>
          )}
        </section>
      )}
      {over && (
        <div className="dk-drop" aria-hidden="true">
          <div className="dk-lens">
            <span className="dk-file">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <b>Drop to add your resume</b>
            <span>We&apos;ll mark {company ? `${company}’s` : "their"} asks with it right away.</span>
          </div>
        </div>
      )}
    </Shell>
  );
}
