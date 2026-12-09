"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ROUTES } from "@/lib/constants";
import { postingAsks } from "@/lib/match/postingAsks";
import { Shell } from "./Shell";
import { Band, Grade, Marked, PlainDoc } from "./Paper";
import { jobLabel, plainLines, sharedWords } from "./jobData";

/*
 * The job page before the match is back: there is no waiting page. The resume is already
 * the page, the job's band clipped to it. In the margin the posting is set out whole, then
 * distilled: the lines about them fall away, their asks stay and grow. Words the posting and
 * the resume share light up on both sides. All of it is read here, from the text itself;
 * nothing is guessed and nothing pretends to be progress. When the match is back the job
 * page takes over in the same place and the asks tie to their lines.
 *
 * With no resume yet the sheet is an empty dashed page, and each ask's thread hangs loose
 * toward it. A file dragged over the page pulls them taut; dropped, the resume inks in.
 */

export type Drop = "" | "over" | "ink";

/** The lines a resume is being read into: a name, then sections (negative starts one). */
const INK_LINES = [34, 62, -18, 100, 92, 58, -22, 70, 96, 88, 94, 64, -20, 66, 90, 84, -16, 78];

const LIST_ITEM = /^\s*(?:[•●▪◦‣*·–—-]|\d{1,2}[.)])\s+/;

export function MatchingView({
  posting,
  resume,
  title = "",
  error,
  pill,
  instant,
  drop = "",
  shake = 0,
}: {
  posting: string;
  /** The resume's text; null when there is none, undefined while it is fetched. */
  resume: string | null | undefined;
  /** The posting's saved title ("Role at Company"), when it has one. */
  title?: string;
  error?: string;
  pill: ReactNode;
  /** Arriving from an earlier view of the same match: start distilled, without motion. */
  instant?: boolean;
  drop?: Drop;
  /** Bumped when a file is refused: the empty sheet shakes. */
  shake?: number;
}) {
  const [phase, setPhase] = useState<"raw" | "list">(instant ? "list" : "raw");
  const { narrow, pz } = useDeskFit();
  const workRef = useRef<HTMLDivElement>(null);
  const postRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (instant) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setPhase("list"), reduce ? 0 : 1100);
    return () => clearTimeout(t);
  }, [instant]);

  const asks = useMemo(() => postingAsks(posting), [posting]);
  const listed = asks.length >= 3;
  const { company, role } = jobLabel(null, title && title !== "Job posting" ? title : titleLine(posting));
  const words = useMemo(() => (posting.match(/\S+/g) || []).length, [posting]);

  // the posting as pasted: its lines, the asks among them
  const lines = useMemo(() => {
    const askSet = new Set(asks.map((a) => a.ask));
    const raw = posting
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 70);
    return raw.map((t, i) => {
      const item = LIST_ITEM.test(t);
      const bare = item ? t.replace(LIST_ITEM, "").trim() : t;
      const head = !item && t.length <= 60 && !/[.!?]$/.test(t) && i + 1 < raw.length && LIST_ITEM.test(raw[i + 1]);
      return { t: bare, item, ask: item && askSet.has(bare), kind: i === 0 ? "co" : head ? "h" : "" };
    });
  }, [posting, asks]);

  // the words both sides share: marked on the resume, and in the asks
  const source = listed ? asks.map((a) => a.ask).join(" \n ") : posting;
  const marks = useMemo(() => {
    const m = new Map<string, string[]>();
    if (!resume) return m;
    plainLines(resume).forEach((l) => {
      if (l.section === "head") return;
      const w = sharedWords(source, l.text);
      if (w.length) m.set(l.key, w);
    });
    return m;
  }, [resume, source]);
  const shared = useMemo(() => {
    const seen = new Map<string, string>();
    [...marks.values()].flat().forEach((w) => seen.has(w.toLowerCase()) || seen.set(w.toLowerCase(), w));
    return [...seen.values()];
  }, [marks]);

  // they light up one word at a time, on both sides at once
  useEffect(() => {
    const root = workRef.current;
    if (!root || phase !== "list" || !shared.length) return;
    const reduce = instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = shared.map((w, i) =>
      setTimeout(
        () => {
          root.querySelectorAll("mark").forEach((m) => m.textContent?.toLowerCase() === w.toLowerCase() && m.classList.add("dk-on"));
        },
        reduce ? 0 : 300 + i * 240
      )
    );
    return () => timers.forEach(clearTimeout);
  }, [phase, shared, instant]);

  // no resume: each ask's thread hangs toward the empty sheet; a file over the page pulls them taut
  const empty = resume === null && drop !== "ink";
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.innerHTML = "";
    svg.setAttribute("class", "dk-threads");
    const work = workRef.current;
    const post = postRef.current;
    const sheet = sheetRef.current;
    if (!work || !post || !sheet || narrow || !empty || !listed || phase !== "list") return;
    let live = true;
    const draw = () => {
      if (!live) return;
      const W = work.getBoundingClientRect();
      const S = sheet.getBoundingClientRect();
      let out = "";
      post.querySelectorAll<HTMLElement>(".dk-da .dk-q").forEach((q, k) => {
        const range = document.createRange();
        range.selectNodeContents(q);
        const rs = range.getClientRects();
        const e = rs[rs.length - 1];
        if (!e) return;
        const x1 = e.right - W.left + 12;
        const y1 = e.top + e.height / 2 - W.top;
        if (drop === "over") {
          const tx = S.left - W.left + 34 * pz;
          const ty = S.top - W.top + Math.min(S.height - 40, (190 + k * 58) * pz);
          const c = Math.max(20, (tx - x1) * 0.5);
          out += `<g><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + c).toFixed(1)} ${y1.toFixed(1)}, ${(tx - c).toFixed(1)} ${ty.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="2.2"/></g>`;
          return;
        }
        // slack: out a little, then it droops, and ends in an open loop
        const len = 26 + ((k * 37) % 3) * 10;
        const ex = x1 + len;
        const ey = y1 + 18 + ((k * 23) % 3) * 5;
        out += `<g><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + len * 0.7).toFixed(1)} ${(y1 - 2).toFixed(1)}, ${(ex + 4).toFixed(1)} ${(ey - 12).toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}"/><circle class="dk-open" cx="${ex.toFixed(1)}" cy="${(ey + 3).toFixed(1)}" r="3"/></g>`;
      });
      svg.innerHTML = out;
      svg.setAttribute("class", `dk-threads ${drop === "over" ? "dk-taut" : "dk-loose"}`);
    };
    draw();
    // after the distil settles, and whenever the page changes size
    const t = setTimeout(draw, 760);
    document.fonts?.ready.then(draw);
    const ro = new ResizeObserver(draw);
    ro.observe(work);
    return () => {
      live = false;
      clearTimeout(t);
      ro.disconnect();
    };
  }, [narrow, empty, listed, phase, drop, pz]);

  const who = company || "They";
  const verb = company ? "asks" : "ask";
  let h2: string;
  let sub = "";
  let stat = "";
  if (error) h2 = error;
  else if (!listed) {
    h2 = resume === null ? "Their posting, kept." : "Reading the posting against your resume.";
    sub = resume === null ? "Add your resume and we'll mark what it answers." : "";
  } else if (phase === "raw") {
    h2 = company || role || "Their posting.";
    sub = "Reading the posting.";
  } else {
    h2 = `${who} ${verb} for ${asks.length} things.`;
    sub = `We read all ${words} words. The rest is about them.${empty ? " Add your resume and each one finds its line." : ""}`;
    if (drop === "ink") stat = "Reading your resume";
    else if (resume) stat = "Looking for each one on your resume";
  }

  const distilled = listed && phase === "list";

  return (
    <Shell current="jobs" title={company || role || "New job"} narrow={narrow} back={{ href: ROUTES.APP.JOBS, label: "Jobs" }} className="dk-jobdesk dk-onejob" pill={pill}>
      <div className={`dk-one dk-matching ${narrow ? "dk-n" : ""} ${instant ? "dk-still" : ""}`} ref={workRef}>
        <aside className="dk-marg" aria-label="Their posting">
          <div className="dk-verdict" aria-live="polite">
            <h2 className={error ? "dk-err" : ""}>{h2}</h2>
            {sub && !error && <p className="dk-vsub">{sub}</p>}
            {stat && !error && (
              <p className="dk-vstat">
                <i aria-hidden="true" />
                {stat}
              </p>
            )}
          </div>
          <div className={`dk-post ${distilled ? "dk-distil" : ""} ${listed ? "" : "dk-flat"}`} ref={postRef}>
            {lines.map((l, i) =>
              l.ask ? (
                <div key={i} className="dk-pl dk-da">
                  <q className="dk-q">{distilled ? <Marked text={l.t} marks={shared} /> : l.t}</q>
                </div>
              ) : (
                <div key={i} className={`dk-pl ${l.kind ? `dk-${l.kind}` : ""} ${l.item ? "dk-li" : ""}`} aria-hidden={distilled ? "true" : undefined}>
                  {l.t}
                </div>
              )
            )}
            {!distilled && <div className="dk-cut" aria-hidden="true" />}
          </div>
        </aside>
        <div className="dk-stk">
          <div className="dk-zoom" style={narrow ? undefined : { zoom: pz }}>
            {!empty && <div className="dk-under2 dk-dash" aria-hidden="true" />}
            <Band company={company} role={role} className="dk-clip" />
            <div className="dk-front">
              {resume || drop === "ink" ? (
                <article className={`dk-page dk-rpage dk-unlit ${drop === "ink" ? "dk-inking" : ""}`} ref={sheetRef} aria-label="Your resume">
                  {!error && (
                    <span className="dk-gbtn" aria-hidden="true">
                      <Grade value={null} size="lg" className="dk-pencil" />
                    </span>
                  )}
                  {resume ? (
                    <PlainDoc text={resume} marks={marks} />
                  ) : (
                    <div className="dk-doc dk-inkdoc">
                      {INK_LINES.map((w, i) => (
                        <i key={i} className={w < 0 ? "dk-gap" : ""} style={{ width: `${Math.abs(w)}%` }} />
                      ))}
                    </div>
                  )}
                </article>
              ) : (
                <article
                  key={shake}
                  className={`dk-page dk-rpage ${resume === null ? "dk-empty" : "dk-blank"} ${drop === "over" ? "dk-over" : ""} ${shake ? "dk-no" : ""}`}
                  ref={sheetRef}
                  aria-label="Your resume goes here"
                >
                  {resume === null && (
                    <div className="dk-dropin">
                      <span className="dk-mdoc" aria-hidden="true">
                        <i style={{ top: 14, width: 26 }} />
                        <i style={{ top: 24, width: 40 }} />
                        <i style={{ top: 32, width: 36 }} />
                        <i style={{ top: 40, width: 40 }} />
                        <i style={{ top: 50, width: 30 }} />
                        <i style={{ top: 58, width: 38 }} />
                      </span>
                      <b>{drop === "over" ? "Drop it." : "Your resume goes here."}</b>
                      <span>{drop === "over" ? "Each ask ties to the line that answers it." : "Drop it on this page, or choose a file. PDF or Word."}</span>
                    </div>
                  )}
                </article>
              )}
            </div>
          </div>
        </div>
        <svg className="dk-threads" ref={svgRef} aria-hidden="true" />
      </div>
    </Shell>
  );
}

/** The job page's sizes: narrow below 1100px, else the page's zoom beside a 330px margin. */
export function useDeskFit() {
  const [narrow, setNarrow] = useState(false);
  const [pz, setPz] = useState(1);
  useLayoutEffect(() => {
    const fit = () => {
      const desk = document.getElementById("dk-desk");
      if (!desk) return;
      const cs = getComputedStyle(desk);
      const room = desk.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const isNarrow = window.innerWidth < 1100;
      setNarrow(isNarrow);
      const beside = room >= 1330;
      setPz(isNarrow ? 1 : Math.max(0.6, Math.min(1, (room - 330 - 64 - (beside ? 150 : 0)) / 793.7)));
    };
    fit();
    window.addEventListener("resize", fit);
    // A scrollbar arriving with the content narrows the desk: fit again.
    const desk = document.getElementById("dk-desk");
    const ro = desk ? new ResizeObserver(fit) : null;
    if (desk) ro!.observe(desk);
    return () => {
      window.removeEventListener("resize", fit);
      ro?.disconnect();
    };
  }, []);
  return { narrow, pz };
}

/** The posting's first line, when it reads like a title ("Data Analyst at Brightline"); else nothing. */
function titleLine(posting: string) {
  const first = posting
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean);
  if (!first || first.length > 80 || /[.!?]$/.test(first) || /^(about|job description|overview|the role|summary|description|who we are|we are|our)\b/i.test(first)) return "";
  return first;
}
