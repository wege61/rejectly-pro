"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import { INK, cvBlocks } from "@/lib/pdf/cvLayout";
import { FIXED_SUFFIX, resumeText } from "@/lib/match/resumeText";
import type { Asks } from "@/lib/match/asks";
import type { GeneratedCV } from "@/types/cv";
import { Shell } from "./Shell";
import { Band, CvDoc, Grade, PASS, PlainDoc, shortDate } from "./Paper";
import { changedBlocks, jobLabel } from "./jobData";
import { useDeskFit } from "./MatchingView";
import { fixStory, uploadStory, type StoryNote } from "./resumeNotes";
import { FolderTabs } from "./FolderTabs";

/*
 * Resumes: not a list of files, a story. Your resume lies open, its grade circled on the paper.
 * The margin says what changed and why, in pencil, each note tied to its line. Hold the page:
 * the upload it was fixed from, with the red pen on it. The versions tailored for jobs stick up
 * above the page as black tabs, grade on the tab; your own is paper. One pill: download it.
 */

const TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const count = (n: number) => NUM[n] ?? String(n);

interface Own {
  id: string;
  title: string;
  text: string;
  at: string;
  /** The fix made from this upload, if there is one. */
  fixed: { id: string; cv: GeneratedCV; score: number | null; before: number | null; at: string } | null;
  /** Written on the page in the builder: its structure. */
  built: { cv: GeneratedCV; score: number | null } | null;
}
interface Version {
  reportId: string;
  company: string;
  role: string;
  cv: GeneratedCV;
  score: number | null;
  /** The resume it was tailored from, as text. */
  base: string;
  cvId: string;
}
type Pick = { own: string } | { job: string } | { add: true };

function useResumes() {
  const { user } = useAuth();
  const [data, setData] = useState<{ own: Own[]; versions: Version[] } | null>(null);
  const [n, setN] = useState(0);
  const reload = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    let live = true;
    (async () => {
      const [docs, fixes, reports, builds] = await Promise.all([
        supabase.from("documents").select("id, title, text, created_at, file_url").eq("user_id", user.id).eq("type", "cv").not("title", "like", `%${FIXED_SUFFIX}`).order("created_at", { ascending: false }),
        supabase.from("optimized_cvs").select("id, text, after_score, before_score, created_at").eq("user_id", user.id).eq("source", "ats-optimizer").order("created_at", { ascending: false }),
        supabase
          .from("reports")
          .select("id, cv_id, job_ids, generated_cv, optimized_score, created_at, asks:score_breakdown->asks")
          .eq("user_id", user.id)
          .not("generated_cv", "is", null)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase.from("optimized_cvs").select("original_cv_id, text, after_score").eq("user_id", user.id).eq("source", "builder"),
      ]);
      const parse = (t?: string | null) => {
        try {
          const v = t ? JSON.parse(t) : null;
          return v && v.contact ? (v as GeneratedCV) : null;
        } catch {
          return null;
        }
      };
      const uploads = docs.data || [];
      // A fix belongs to the newest upload made before it.
      const own: Own[] = uploads.map((d, i) => {
        const newer = uploads[i - 1];
        const fx = (fixes.data || []).find((f) => new Date(f.created_at) >= new Date(d.created_at) && (!newer || new Date(f.created_at) < new Date(newer.created_at)));
        let cv: GeneratedCV | null = null;
        try {
          cv = fx ? (JSON.parse(fx.text) as GeneratedCV) : null;
        } catch {
          cv = null;
        }
        const b = d.file_url === BUILT ? (builds.data || []).find((x) => x.original_cv_id === d.id) : null;
        const bcv = d.file_url === BUILT ? parse(b?.text) || parse(d.text) : null;
        return {
          id: d.id,
          title: d.title || "Your resume",
          text: bcv ? resumeText(bcv) : d.text || "",
          at: d.created_at,
          fixed: fx && cv ? { id: fx.id, cv, score: fx.after_score, before: fx.before_score, at: fx.created_at } : null,
          built: bcv ? { cv: bcv, score: b?.after_score ?? null } : null,
        };
      });
      const rows = reports.data || [];
      const jobIds = [...new Set(rows.map((r) => (r.job_ids as string[])?.[0]).filter(Boolean))];
      const cvIds = [...new Set(rows.map((r) => r.cv_id as string))];
      const [jobs, bases] = await Promise.all([
        jobIds.length ? supabase.from("documents").select("id, title").in("id", jobIds) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
        cvIds.length ? supabase.from("documents").select("id, text").in("id", cvIds) : Promise.resolve({ data: [] as { id: string; text: string }[] }),
      ]);
      const titleOf = new Map((jobs.data || []).map((j) => [j.id, j.title as string]));
      const textOf = new Map((bases.data || []).map((b) => [b.id, b.text as string]));
      const versions: Version[] = rows.map((r) => ({
        reportId: r.id,
        ...jobLabel(r.asks as Asks | null, titleOf.get((r.job_ids as string[])?.[0]) || ""),
        cv: r.generated_cv as GeneratedCV,
        score: r.optimized_score ?? null,
        base: textOf.get(r.cv_id) || "",
        cvId: r.cv_id,
      }));
      if (live) setData({ own, versions });
    })();
    return () => {
      live = false;
    };
  }, [user, n]);
  return { data, reload };
}

const BUILT = "builder://local";
const plainTitle = (t: string) => t.replace(FIXED_SUFFIX, "").replace(/\.(pdf|docx?)$/i, "");

export function Resumes() {
  const router = useRouter();
  const { data, reload } = useResumes();
  const { narrow, pz } = useDeskFit();
  const [pick, setPick] = useState<Pick | null>(null);
  const [hold, setHold] = useState(false);
  const [menu, setMenu] = useState(false);
  const [del, setDel] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [shake, setShake] = useState(0);
  const [pulled, setPulled] = useState(0);
  const workRef = useRef<HTMLDivElement>(null);
  const margRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const depth = useRef(0);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("add")) {
      setPick({ add: true });
      window.history.replaceState({}, "", "/cv");
    }
  }, []);
  const own = data?.own || [];
  const versions = data?.versions || [];
  const adding = !!data && (!own.length || (pick && "add" in pick));
  const mine = !adding ? own.find((o) => pick && "own" in pick && o.id === pick.own) || (pick && "job" in pick ? null : own[0]) : null;
  const version = !adding && pick && "job" in pick ? versions.find((v) => v.reportId === pick.job) || null : null;

  /* the page and its story */
  const view = useMemo(() => {
    if (version) {
      const blocks = cvBlocks(version.cv);
      const changed = new Set(changedBlocks(blocks, version.base).map((c) => c.key));
      return { kind: "job" as const, blocks, changed, notes: [] as StoryNote[], score: version.score };
    }
    if (!mine) return null;
    const up = uploadStory(mine.text);
    if (mine.built && !mine.fixed) return { kind: "built" as const, blocks: cvBlocks(mine.built.cv), changed: new Set<string>(), notes: [] as StoryNote[], score: mine.built.score ?? up.score };
    if (mine.fixed && !hold) {
      const blocks = cvBlocks(mine.fixed.cv);
      const story = fixStory(mine.fixed.cv, blocks, mine.text);
      return { kind: "fixed" as const, blocks, changed: story.changed, notes: story.notes, score: mine.fixed.score, before: mine.fixed.before ?? up.score };
    }
    return { kind: "upload" as const, blocks: null, changed: null, notes: up.notes, score: mine.fixed?.before ?? up.score };
  }, [version, mine, hold]);
  const red = view?.kind === "upload";
  const anchor = (key: string) => `rs-${key.replace(".", "-")}`;
  const ids = useMemo(() => new Map((view?.notes || []).map((n) => [n.key, anchor(n.key)])), [view]);
  const before = useMemo(() => {
    if (!narrow || !view) return undefined;
    const by = new Map<string, StoryNote[]>();
    view.notes.forEach((n) => by.set(n.key, [...(by.get(n.key) || []), n]));
    const out = new Map<string, ReactNode>();
    by.forEach((ns, key) =>
      out.set(
        key,
        <div className={`dk-they ${red ? "dk-redn" : "dk-pnote"}`} key={key}>
          {ns.map((n) => (
            <span key={n.b}>{n.b}</span>
          ))}
        </div>
      )
    );
    return out;
  }, [narrow, view, red]);

  /* the margin: each note level with its line, a pencil thread to it */
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const marg = margRef.current;
    const work = workRef.current;
    if (!svg) return;
    svg.innerHTML = "";
    if (!marg || !work || narrow || !view) return;
    let live = true;
    const place = () => {
      if (!live) return;
      const W = work.getBoundingClientRect();
      const M = marg.getBoundingClientRect();
      const head = marg.querySelector<HTMLElement>(".dk-verdict");
      let last = head ? head.offsetTop + head.offsetHeight + 30 : 0;
      const items = [...marg.querySelectorAll<HTMLElement>("[data-to]")]
        .map((el) => ({ el, t: document.getElementById(el.dataset.to!) }))
        .filter((x): x is { el: HTMLElement; t: HTMLElement } => !!x.t)
        .map((x) => ({ ...x, r: x.t.getBoundingClientRect() }))
        .sort((a, b) => a.r.top - b.r.top);
      let out = "";
      items.forEach(({ el, r }) => {
        const y = Math.max(r.top - M.top + Math.min(r.height, 22) / 2 - 11, last);
        el.style.top = `${y}px`;
        last = y + el.offsetHeight + 18;
      });
      items.forEach(({ el, r }) => {
        const b = el.querySelector("b");
        if (!b) return;
        const range = document.createRange();
        range.selectNodeContents(b);
        const rs = range.getClientRects();
        const e = rs[rs.length - 1];
        if (!e) return;
        const x1 = e.right - W.left + 12;
        const y1 = e.top + e.height / 2 - W.top;
        const x2 = r.left - W.left - 10;
        const y2 = r.top + Math.min(r.height, 22) / 2 - W.top;
        const c = Math.max(30, (x2 - x1) * 0.5);
        out += `<g><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + c).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - c).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.2"/></g>`;
      });
      marg.style.minHeight = `${last}px`;
      svg.innerHTML = out;
      svg.setAttribute("class", `dk-threads ${red ? "dk-redt" : ""}`);
    };
    place();
    const t = setTimeout(place, 420);
    document.fonts?.ready.then(place);
    const ro = new ResizeObserver(place);
    ro.observe(work);
    return () => {
      live = false;
      clearTimeout(t);
      ro.disconnect();
    };
  }, [narrow, view, red, pz]);

  /* hold the page, or Space: the upload underneath */
  const canHold = !!mine?.fixed && !version && !adding;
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
    if (!canHold || (e.target as HTMLElement).closest("a")) return;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHold(true), delay);
  };
  const holdOff = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setHold(false);
  };

  const choose = (p: Pick) => {
    setPick(p);
    setMenu(false);
    setDel(false);
    setError("");
    setPulled((n) => n + 1);
    document.getElementById("dk-desk")?.scrollTo({ top: 0 });
  };

  /* a new upload: the whole page takes the file */
  const add = useCallback(
    async (file: File | undefined) => {
      if (!file || busy) return;
      const refuse = (m: string) => {
        setError(m);
        setShake((n) => n + 1);
      };
      if (file.type.startsWith("image/")) return refuse("That's a picture. We need the PDF or Word file.");
      if (!TYPES.includes(file.type)) return refuse("That isn't a PDF or Word file.");
      if (file.size > 5 * 1024 * 1024) return refuse("That file is over 5 MB.");
      setBusy("Reading your resume");
      setError("");
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/cv/upload", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      setBusy("");
      if (!res.ok || !body.document?.id) return refuse(body.error || "We couldn't read that file. Try another.");
      track("resume_added", { from: "resumes" });
      setPick({ own: body.document.id });
      setPulled((n) => n + 1);
      reload();
    },
    [busy, reload]
  );
  useEffect(() => {
    if (!adding) return;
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
  }, [adding, add]);

  useEffect(() => {
    if (!menu) return;
    const down = (e: PointerEvent) => !(e.target as HTMLElement).closest(".dk-rmenu, .dk-dots3") && setMenu(false);
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [menu]);

  const pdf = useCallback(async (cv: GeneratedCV, name: string) => {
    const { generateCVPDF } = await import("@/lib/pdf/cvGenerator");
    const who = (cv.contact?.name || "Resume").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "_");
    (await generateCVPDF({ ...cv, themeColor: cv.themeColor || INK })).save(`${who}_Resume${name ? `_${name.replace(/[^\p{L}\p{N}]/gu, "")}` : ""}.pdf`);
    track("resume_downloaded", { from: "resumes" });
  }, []);

  const jobsOf = (o: Own) => versions.filter((v) => v.cvId === o.id).length;
  const remove = useCallback(async () => {
    if (!mine) return;
    setBusy("Deleting it");
    const supabase = createClient();
    const { error: e } = await supabase.from("documents").delete().eq("id", mine.id);
    if (!e && mine.fixed) await supabase.from("optimized_cvs").delete().eq("id", mine.fixed.id);
    if (!e && mine.built) await supabase.from("optimized_cvs").delete().eq("source", "builder").eq("original_cv_id", mine.id);
    setBusy("");
    setDel(false);
    if (e) return setError("We couldn't delete it. Try again.");
    track("resume_deleted", {});
    setPick(null);
    reload();
  }, [mine, reload]);

  if (!data) return <Shell current="resumes">{null}</Shell>;

  /* ---------- the margin ---------- */
  let h2: ReactNode;
  let sub = "";
  let meta: ReactNode = null;
  if (adding) {
    h2 = own.length ? "Another resume?" : "Start with the resume you have.";
    sub = own.length
      ? "For a different field. Keep both: each job matches with the one you choose."
      : "Any shape. We read it the way an ATS does and mark every problem in red pen.";
  } else if (version) {
    const n = view?.changed?.size ?? 0;
    h2 = `${version.company || version.role || "This job"} version.`;
    sub = n ? `${count(n)} ${n === 1 ? "line" : "lines"} reworded for their posting. Nothing added.` : "In their words. Nothing added.";
    meta = (
      <p className="dk-lmeta">
        <Link href={`/jobs/${version.reportId}`}>Open the job ›</Link>
      </p>
    );
  } else if (mine && view) {
    const n = view.notes.length;
    if (view.kind === "fixed") {
      const pass = (view.score ?? 0) >= PASS;
      h2 = (
        <>
          <span className={pass ? "dk-ok" : "dk-err"}>{view.score ?? "…"}.</span> {pass ? "Ready to send." : "Better. Not there yet."}
        </>
      );
      sub = narrow ? `Fixed from your upload on ${shortDate(mine.fixed!.at)}. Hold the page to see your upload.` : `Fixed from your upload on ${shortDate(mine.fixed!.at)}. Here's what changed, and why.`;
    } else if (view.kind === "built") {
      const pass = (view.score ?? 0) >= PASS;
      h2 = (
        <>
          <span className={pass ? "dk-ok" : "dk-err"}>{view.score ?? "…"}.</span> {pass ? "Ready to send." : "Not there yet."}
        </>
      );
      sub = "Written on the page. Change anything there; what you see is the PDF.";
    } else if (hold) {
      h2 = <span className="dk-err">{view.score} when you uploaded it.</span>;
      sub = `${count(n)} ${n === 1 ? "thing" : "things"} an ATS tripped on. Let go to see ${n === 1 ? "it" : "them"} fixed.`;
    } else if ((view.score ?? 0) >= PASS && !n) {
      h2 = (
        <>
          <span className="dk-ok">{view.score}.</span> It reads well.
        </>
      );
      sub = "An ATS reads every part of it.";
    } else {
      h2 = <span className={(view.score ?? 0) >= PASS ? "" : "dk-err"}>{view.score}. An ATS will trip on {count(n).toLowerCase()} {n === 1 ? "thing" : "things"}.</span>;
      sub = "Each one is marked in red on its line. Fixing them is one credit.";
    }
    const jobs = jobsOf(mine);
    meta = (
      <p className="dk-lmeta">
        {mine.title}
        {jobs > 0 && ` · Base for ${jobs} ${jobs === 1 ? "job" : "jobs"}`}
      </p>
    );
  }

  /* ---------- the tabs ---------- */
  const current = adding ? "add" : version ? version.reportId : mine?.id;
  const tabs = own.length ? (
    <FolderTabs
      label="Your resumes"
      narrow={narrow}
      current={current || ""}
      onOpen={(id) => choose(own.some((o) => o.id === id) ? { own: id } : { job: id })}
      tabs={[
        ...own.map((o, i) => ({ id: o.id, label: i === 0 ? "Your resume" : plainTitle(o.title), kind: "mine" as const, score: o.fixed?.score ?? o.built?.score ?? uploadStory(o.text).score, pass: (o.fixed?.score ?? o.built?.score ?? 0) >= PASS, sub: "Yours" })),
        ...versions.map((v) => ({ id: v.reportId, label: v.company || v.role || "Job posting", sub: v.company && v.role ? v.role : undefined, score: v.score, pass: (v.score ?? 0) >= PASS })),
      ]}
      after={
        current !== "add" || narrow ? (
          <button type="button" className={`dk-ftab dk-add dk-ftail ${current === "add" ? "dk-on" : ""}`} aria-current={current === "add" ? "page" : undefined} onClick={() => choose({ add: true })}>
            + New
          </button>
        ) : null
      }
    />
  ) : null;

  /* ---------- the pill ---------- */
  const fileInput = (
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
  );
  const pill = (() => {
    if (busy)
      return (
        <div className="dk-pane" aria-live="polite">
          <span className="dk-tx">
            <b className="dk-dots">{busy}</b>
          </span>
          <div className="dk-progress" aria-hidden="true" />
        </div>
      );
    if (del && mine) {
      const jobs = jobsOf(mine);
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b className="dk-err">Delete {own[0]?.id === mine.id ? "your resume" : plainTitle(mine.title)}?</b>
            <small>{jobs ? `The ${jobs === 1 ? "job" : `${jobs} jobs`} matched with it go too, letters and all.` : "It can't be brought back."}</small>
          </span>
          <button type="button" className="dk-btn dk-two" onClick={() => setDel(false)}>
            Cancel
          </button>
          <button type="button" className="dk-btn dk-danger" onClick={remove}>
            Delete
          </button>
        </div>
      );
    }
    if (adding)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            {error ? <b className="dk-err">{error}</b> : <b>{own.length ? "Add another resume." : "Drop it on the page."}</b>}
            <small className="dk-hideP">{own.length ? "Drop it anywhere on the page. PDF or Word." : "Or choose a file. PDF or Word, any shape."}</small>
          </span>
          {own.length > 0 && (
            <button type="button" className="dk-btn dk-two dk-hideP" onClick={() => choose({ own: own[0].id })}>
              Cancel
            </button>
          )}
          <button type="button" className="dk-btn" onClick={() => input.current?.click()}>
            Choose a file
          </button>
          {fileInput}
        </div>
      );
    if (version)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>
              {version.score ?? "…"} for {version.company || "this job"}.
            </b>
            <small className="dk-hideP">The version you send them.</small>
          </span>
          <Link className="dk-btn dk-two dk-hideP" href={`/jobs/${version.reportId}`}>
            Open the job
          </Link>
          <button type="button" className="dk-btn" onClick={() => pdf(version.cv, version.company)}>
            Download
          </button>
        </div>
      );
    if (!mine || !view) return null;
    const dots = (
      <button type="button" className="dk-dots3" aria-label="More" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
        •••
      </button>
    );
    if (hold)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Your upload, {shortDate(mine.at)}.</b>
            <small>Let go to see it fixed.</small>
          </span>
        </div>
      );
    if (view.kind === "fixed" || view.kind === "built")
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            {error ? <b className="dk-err">{error}</b> : <b>{(view.score ?? 0) >= PASS ? `${view.score}. Ready to send.` : `${view.score ?? "…"} after the fix.`}</b>}
            <small className="dk-hideP">Your base for every job you paste.</small>
          </span>
          {dots}
          <button type="button" className="dk-btn" onClick={() => pdf((mine.fixed ?? mine.built)!.cv, "")}>
            Download
          </button>
        </div>
      );
    const n = view.notes.length;
    if ((view.score ?? 0) >= PASS && !n)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>{view.score}. It reads well.</b>
            <small className="dk-hideP">Paste a job and we tailor it to their words.</small>
          </span>
          {dots}
          <Link className="dk-btn" href={ROUTES.APP.JOBS}>
            Paste a job
          </Link>
        </div>
      );
    return (
      <div className="dk-pane">
        <span className="dk-tx">
          {error ? (
            <b className="dk-err">{error}</b>
          ) : (
            <b className="dk-err">
              <span className="dk-hideP">
                {view.score}. {count(n)} {n === 1 ? "thing" : "things"} to fix.
              </span>
              <span className="dk-showP">{count(n)} to fix.</span>
            </b>
          )}
          <small className="dk-hideP">We fix them on the page. You fill the blanks.</small>
        </span>
        {dots}
        <button type="button" className="dk-btn" onClick={() => router.push(ROUTES.APP.ATS_OPTIMIZER)}>
          Fix {n === 1 ? "it" : n > 10 ? "them" : `all ${count(n).toLowerCase()}`} <small>1 credit</small>
        </button>
      </div>
    );
  })();

  /* ---------- the page ---------- */
  const tag = version ? (
    <Band company={version.company} role={version.role} className="dk-clip" />
  ) : adding ? (
    <div className="dk-band dk-clip dk-ptab dk-dash">
      <b>New resume</b>
      <i>PDF or Word</i>
    </div>
  ) : mine ? (
    <div className="dk-band dk-clip dk-ptab">
      <b>Your resume</b>
      <i>{mine.fixed && !hold ? `fixed ${shortDate(mine.fixed.at)}` : mine.built ? "built on the page" : "as uploaded"}</i>
    </div>
  ) : null;

  const page = adding ? (
    <article key={`add-${shake}`} className={`dk-page dk-rpage dk-empty ${over ? "dk-over" : ""} ${shake ? "dk-no" : ""}`} aria-label="Your resume goes here">
      <div className="dk-dropin">
        <span className="dk-mdoc" aria-hidden="true">
          <i style={{ top: 14, width: 26 }} />
          <i style={{ top: 24, width: 40 }} />
          <i style={{ top: 32, width: 36 }} />
          <i style={{ top: 40, width: 40 }} />
          <i style={{ top: 50, width: 30 }} />
          <i style={{ top: 58, width: 38 }} />
        </span>
        <b>{over ? "Drop it." : "Your resume goes here."}</b>
        <span>{over ? "We read it the way an ATS does." : "Drop it on this page, or choose a file. PDF or Word."}</span>
        {!own.length && !over && (
          <Link className="dk-scratch" href="/cv/builder">
            Or build one from scratch ›
          </Link>
        )}
      </div>
    </article>
  ) : view ? (
    <article
      className={`dk-page dk-rpage ${red ? "dk-orig" : ""} ${canHold ? "dk-holdable" : ""}`}
      aria-label={version ? `Your resume for ${version.company}` : "Your resume"}
      onPointerDown={holdOn(220)}
      onPointerUp={holdOff}
      onPointerLeave={holdOff}
      onPointerCancel={holdOff}
      onContextMenu={(e) => canHold && e.preventDefault()}
    >
      <span className="dk-gbtn" aria-hidden="true">
        <Grade value={view.score ?? null} size="lg" />
      </span>
      {view.kind === "upload" ? (
        <PlainDoc text={mine!.text} ids={ids} before={before} />
      ) : (
        <CvDoc cv={version ? version.cv : (mine!.fixed ?? mine!.built)!.cv} blocks={view.blocks!} changed={view.changed!} ids={ids} before={before} />
      )}
    </article>
  ) : null;

  return (
    <Shell current="resumes" narrow={narrow} className="dk-jobdesk dk-onejob dk-inletters dk-resumes" pill={pill ? <div className="dk-pill">{pill}</div> : null}>
      {menu && (
        <div className="dk-rmenu" role="menu">
          {mine && (mine.fixed || mine.built) && !version && (
            <Link role="menuitem" href={mine.fixed ? `/cv/builder?fix=${mine.fixed.id}` : `/cv/builder?id=${mine.id}`} onClick={() => setMenu(false)}>
              Edit on the page
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false);
              input.current?.click();
            }}
          >
            Replace with a new upload
          </button>
          <hr />
          <button
            type="button"
            role="menuitem"
            className="dk-dz"
            onClick={() => {
              setMenu(false);
              setDel(true);
            }}
          >
            Delete
          </button>
        </div>
      )}
      {!adding && fileInput}
      <div className={`dk-one ${narrow ? "dk-n" : ""}`} ref={workRef}>
        <aside className={`dk-marg ${red ? "dk-redm" : ""}`} ref={margRef} aria-label="What changed, and why">
          <div className="dk-verdict">
            <h2>{h2}</h2>
            {sub && <p className="dk-vsub">{sub}</p>}
            {meta}
          </div>
          {!narrow &&
            view?.notes.map((n) => (
              <div key={`${n.key}-${n.b}`} className={`dk-fn ${red ? "dk-pen" : ""}`} data-to={anchor(n.key)}>
                <b>{n.b}</b>
                {n.s && <small>{n.s}</small>}
              </div>
            ))}
        </aside>
        {narrow && tabs}
        <div className="dk-stk">
          {canHold && (
            <button
              type="button"
              className={`dk-glass dk-holdc dk-rhold ${hold ? "dk-on" : ""}`}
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
              Hold for the original
            </button>
          )}
          <div className="dk-zoom" style={narrow ? undefined : { zoom: pz }}>
            {!narrow && tabs}
            {tag}
            <div className="dk-front" key={`${current}-${pulled}`}>
              {page}
            </div>
          </div>
        </div>
        <svg className="dk-threads" ref={svgRef} aria-hidden="true" />
      </div>
    </Shell>
  );
}
