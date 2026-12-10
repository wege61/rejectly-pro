"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import { previewFor, rememberPreview } from "@/lib/match/pending";
import { Shell } from "./Shell";
import { MatchingView, type Drop } from "./MatchingView";

/*
 * A posting kept before there was a resume. It is the job page already: their asks in the
 * margin, each thread hanging loose toward an empty sheet. Drop the resume anywhere on the
 * page, or choose it: it inks in, and the match runs in the same place.
 */

const TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export function KeptJob({ jobId }: { jobId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const [seen] = useState(() => previewFor(jobId));
  const [job, setJob] = useState<{ title: string; text: string } | null>(seen ? { title: "", text: seen.posting } : null);
  const [missing, setMissing] = useState(false);
  const [resume, setResume] = useState<string | null | undefined>(null);
  const [busy, setBusy] = useState<"" | "reading" | "matching">("");
  const [error, setError] = useState<{ b: string; s: string } | null>(null);
  const [drop, setDrop] = useState<Drop>("");
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const match = useCallback(
    async (text: string, cvId?: string) => {
      setBusy("matching");
      setError(null);
      const res = await fetch("/api/jobs/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId, cvId }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.reportId) {
        track("job_matched", { score: data.fitScore });
        if (job) rememberPreview(data.reportId, { posting: job.text, resume: text, title: job.title });
        router.replace(`/jobs/${data.reportId}`);
        return;
      }
      setBusy("");
      setError({ b: data.error || "We couldn't match that.", s: "Try again in a moment." });
    },
    [jobId, router, job]
  );

  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    let live = true;
    (async () => {
      const [{ data: doc }, { count }] = await Promise.all([
        supabase.from("documents").select("title, text").eq("id", jobId).eq("user_id", user.id).eq("type", "job").maybeSingle(),
        supabase.from("documents").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("type", "cv"),
      ]);
      if (!live) return;
      if (!doc) return setMissing(true);
      setJob({ title: doc.title || "", text: doc.text || "" });
      // The resume arrived some other way (the desk, another tab): show it, and match now.
      if (count) {
        const r = await fetch("/api/jobs/match").then((x) => x.json()).catch(() => ({}));
        if (live && typeof r.text === "string") setResume(r.text);
      }
    })();
    return () => {
      live = false;
    };
  }, [user, jobId]);

  // a resume on the page and nothing running: match
  const started = useRef(false);
  useEffect(() => {
    if (!resume || !job || busy || started.current) return;
    started.current = true;
    match(resume);
  }, [resume, job, busy, match]);

  const refuse = (b: string, s: string) => {
    setError({ b, s });
    setShake((n) => n + 1);
  };

  const add = useCallback(
    async (file: File | undefined) => {
      if (!file || busy) return;
      if (file.type.startsWith("image/")) return refuse("That's a picture.", "We need the PDF or Word file of your resume.");
      if (!TYPES.includes(file.type)) return refuse("That isn't a PDF or Word file.", "Your resume as a PDF or Word file, up to 5 MB.");
      if (file.size > 5 * 1024 * 1024) return refuse("That file is over 5 MB.", "Your resume as a PDF or Word file, up to 5 MB.");
      setBusy("reading");
      setError(null);
      setDrop("ink");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/cv/upload", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      setDrop("");
      if (!res.ok || !data.document?.id) {
        setBusy("");
        return refuse(data.error || "We couldn't read that file.", "Try another, or the PDF your resume builder exports.");
      }
      track("resume_added", { from: "job" });
      started.current = true;
      const text = typeof data.text === "string" ? data.text : "";
      setResume(text || null);
      match(text, data.document.id);
    },
    [busy, match]
  );

  // The whole page takes the file; the sheet only shows where it goes.
  useEffect(() => {
    const files = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    const enter = (e: DragEvent) => {
      if (!files(e) || busy) return;
      e.preventDefault();
      depth.current++;
      setDrop("over");
    };
    const leave = (e: DragEvent) => {
      if (!files(e) || busy) return;
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setDrop("");
    };
    const overIt = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth.current = 0;
      setDrop("");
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
  }, [add, busy]);

  if (missing)
    return (
      <Shell current="jobs" title="Not found" back={{ href: ROUTES.APP.JOBS, label: "Jobs" }}>
        <div className="dk-inner">
          <h1 className="dk-say">
            This job isn&apos;t on your desk. <em>It may have been deleted.</em>
          </h1>
        </div>
      </Shell>
    );
  if (!job) return <Shell current="jobs" title=" " back={{ href: ROUTES.APP.JOBS, label: "Jobs" }}>{null}</Shell>;

  const pill = (
    <div className="dk-pill">
      <div className="dk-pane">
        <span className="dk-tx" aria-live="polite">
          {busy ? (
            <>
              <b className="dk-dots">{busy === "reading" ? "Reading your resume" : "Reading it against your resume"}</b>
              <small className="dk-hideP">{busy === "reading" ? "Then each ask finds its line." : "Matching is free."}</small>
            </>
          ) : error ? (
            <>
              <b className="dk-err">{error.b}</b>
              <small>{error.s}</small>
            </>
          ) : (
            <>
              <b>Now your resume, to tie their asks.</b>
              <small className="dk-hideP">Drop it anywhere on the page. PDF or Word. Free.</small>
            </>
          )}
        </span>
        {!busy && (
          <button type="button" className="dk-btn" onClick={() => input.current?.click()}>
            Choose a file
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept=".pdf,.docx"
          hidden
          onChange={(e) => {
            add(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {busy && <div className="dk-progress" aria-hidden="true" />}
    </div>
  );

  return <MatchingView posting={job.text} title={job.title} resume={resume} pill={pill} instant={!!seen} drop={drop} shake={shake} />;
}
