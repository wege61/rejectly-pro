"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import { clearPendingPosting, pendingPosting, rememberPreview, setPendingPosting, startMatch } from "@/lib/match/pending";
import { MatchingView } from "./MatchingView";

/*
 * /jobs/new: the posting the pill just took, matched in place. The page is the job page from
 * the first moment; when the match comes back the URL becomes the job's and the job page
 * takes over where this one stands. With no resume yet, the posting is kept and its page
 * asks for one. Arriving here with nothing to match (a reload, a bookmark) goes to Jobs.
 */
export function NewMatch() {
  const router = useRouter();
  const [posting] = useState(() => pendingPosting());
  const [resume, setResume] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);
  const resumeRef = useRef<string | null | undefined>(undefined);
  resumeRef.current = resume;

  useEffect(() => {
    if (!posting) router.replace(ROUTES.APP.JOBS);
  }, [posting, router]);

  useEffect(() => {
    if (!posting) return;
    let live = true;
    fetch("/api/jobs/match")
      .then((r) => r.json())
      .then((d) => live && setResume(typeof d.text === "string" ? d.text : null))
      .catch(() => live && setResume(null));
    return () => {
      live = false;
    };
  }, [posting]);

  useEffect(() => {
    if (!posting) return;
    let live = true;
    setError("");
    startMatch(posting).then((r) => {
      if (!live) return;
      if ("error" in r) {
        setError(r.error);
        return;
      }
      clearPendingPosting();
      if ("waiting" in r) {
        track("job_kept", {});
        rememberPreview(r.jobId, { posting, resume: null });
        router.replace(`/jobs/posting/${r.jobId}`);
        return;
      }
      track("job_matched", { score: r.fitScore });
      rememberPreview(r.reportId, { posting, resume: resumeRef.current ?? null });
      router.replace(`/jobs/${r.reportId}`);
    });
    return () => {
      live = false;
    };
  }, [posting, run, router]);

  if (!posting) return null;

  const pill = error ? (
    <div className="dk-pill">
      <div className="dk-pane">
        <span className="dk-tx">
          <b>Nothing was matched.</b>
          <small className="dk-hideP">Your posting is still here, to change or try again.</small>
        </span>
        <Link
          className="dk-btn dk-two"
          href={ROUTES.APP.JOBS}
          onClick={() => {
            // back to the pill with the posting in it, to change it
            setPendingPosting(posting);
          }}
        >
          Edit it
        </Link>
        <button type="button" className="dk-btn" onClick={() => setRun((n) => n + 1)}>
          Try again
        </button>
      </div>
    </div>
  ) : (
    <div className="dk-pill">
      <div className="dk-pane" aria-live="polite">
        <span className="dk-tx">
          <b className="dk-dots">{resume === null ? "Reading the posting" : "Reading it against your resume"}</b>
          <small className="dk-hideP">{resume === null ? "We keep it. Your resume comes next." : "Matching is free."}</small>
        </span>
      </div>
      <div className="dk-progress" aria-hidden="true" />
    </div>
  );

  return <MatchingView posting={posting} resume={resume} error={error} pill={pill} />;
}
