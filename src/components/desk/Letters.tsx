"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { contactLine } from "@/lib/pdf/cvLayout";
import type { Asks } from "@/lib/match/asks";
import type { SourcedLetter } from "@/lib/letters/sourced";
import type { GeneratedCV } from "@/types/cv";
import { Shell } from "./Shell";
import { Band, LetterDoc, Sheet, letterParagraphs, longDate, shortDate } from "./Paper";
import { jobLabel } from "./jobData";
import { LetterMargin, LetterPage, useLetter, type LetterRow } from "./LetterView";

/* Letters: no index page. The latest letter lies open at real size; the others wait in a deck
   on the left, each a small page under its job's band. A job with a tailored resume and no
   letter is a dashed page in the deck: open it and the pill offers to write it. */

interface Item {
  reportId: string;
  company: string;
  role: string;
  cv: GeneratedCV | null;
  letter: LetterRow | null;
  at: string;
}

const TONES = ["professional", "friendly", "formal"] as const;
const LENGTHS = ["short", "medium", "long"] as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function useLetters() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    if (!user) return;
    const supabase = createClient();
    (async () => {
      const [{ data: reports }, { data: letters }] = await Promise.all([
        supabase
          .from("reports")
          .select("id, job_ids, generated_cv, created_at, asks:score_breakdown->asks")
          .eq("user_id", user.id)
          .not("generated_cv", "is", null)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("cover_letters")
          .select("id, report_id, content, tone, length, created_at, sourced:structured_content->sourced")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);
      const rows = reports || [];
      const jobIds = [...new Set(rows.map((r) => (r.job_ids as string[])?.[0]).filter(Boolean))];
      const { data: jobs } = jobIds.length ? await supabase.from("documents").select("id, title").in("id", jobIds) : { data: [] as { id: string; title: string }[] };
      const titleOf = new Map((jobs || []).map((j) => [j.id, j.title as string]));
      const letterOf = new Map<string, LetterRow>();
      (letters || []).forEach((l) => {
        if (l.report_id && !letterOf.has(l.report_id))
          letterOf.set(l.report_id, { id: l.id, content: l.content, tone: l.tone, length: l.length, created_at: l.created_at, sourced: (l.sourced as SourcedLetter | null) || null });
      });
      setItems(
        rows
          .map((r) => {
            const { company, role } = jobLabel(r.asks as Asks | null, titleOf.get((r.job_ids as string[])?.[0]) || "");
            const letter = letterOf.get(r.id) || null;
            return { reportId: r.id, company, role, cv: (r.generated_cv as GeneratedCV | null) || null, letter, at: letter?.created_at || r.created_at };
          })
          // Letters newest first, then the jobs still waiting for one.
          .sort((a, b) => Number(!!b.letter) - Number(!!a.letter) || +new Date(b.at) - +new Date(a.at))
      );
    })();
  }, [user]);
  return { items, setItems };
}

export function Letters({ initial }: { initial?: string }) {
  const { items, setItems } = useLetters();
  const [openId, setOpenId] = useState<string | null>(initial || null);
  const [opts, setOpts] = useState(false);
  const [tone, setTone] = useState<(typeof TONES)[number]>("professional");
  const [length, setLength] = useState<(typeof LENGTHS)[number]>("medium");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [editing, setEditing] = useState(false);
  const [reading, setReading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const item = items?.find((i) => i.reportId === openId) || items?.[0] || null;
  const letter = item?.letter || null;
  const model = useLetter(letter);
  const name = item ? item.company || item.role || "this job" : "";

  const open = useCallback((id: string) => {
    setOpenId(id);
    setOpts(false);
    setEditing(false);
    setError("");
    const url = new URL(window.location.href);
    url.searchParams.set("r", id);
    window.history.replaceState(null, "", url.toString());
    document.getElementById("dk-desk")?.scrollTo({ top: 0 });
  }, []);

  useLayoutEffect(() => {
    const fit = () => {
      const isNarrow = window.innerWidth < 1180;
      setNarrow(isNarrow);
      const desk = document.getElementById("dk-desk");
      const box = boxRef.current;
      if (!desk || !box) return;
      const cs = getComputedStyle(desk);
      const room = desk.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      box.style.setProperty("--pz", Math.max(0.3, Math.min(1, (room - 150 - 280 - 72) / 793.7)).toFixed(4));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [items]);

  const write = useCallback(async () => {
    if (!item) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/cover-letter/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: item.reportId, tone, length, language: "en", existingLetterId: item.letter?.id }),
      });
      const data = await res.json().catch(() => ({}));
      const c = data.coverLetter;
      if (!res.ok || !c?.content) throw new Error(data.error || "We couldn't write it. Try again.");
      const row: LetterRow = { id: c.id, content: c.content, tone: c.tone, length: c.length, created_at: new Date().toISOString(), sourced: c.sourced || null };
      setItems((list) => (list ? list.map((i) => (i.reportId === item.reportId ? { ...i, letter: row, at: row.created_at } : i)) : list));
      track("letter_written", { tone, length, from: "letters" });
      setOpts(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  }, [item, tone, length, setItems]);

  const pdf = useCallback(async () => {
    if (!item?.letter) return;
    const { generateLetterPDF } = await import("@/lib/pdf/letterPdf");
    const doc = await generateLetterPDF({
      paragraphs: letterParagraphs(item.letter.content),
      name: item.cv?.contact?.name,
      contact: item.cv ? contactLine(item.cv) : undefined,
      date: longDate(item.letter.created_at),
    });
    const who = (item.cv?.contact?.name || "Cover").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "_");
    doc.save(`${who}_Cover_Letter_${(item.company || "job").replace(/[^\p{L}\p{N}]/gu, "")}.pdf`);
    track("letter_downloaded", { from: "letters" });
  }, [item]);

  const copy = useCallback(async () => {
    if (!item?.letter) return;
    await navigator.clipboard.writeText(letterParagraphs(item.letter.content).join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }, [item]);

  // Done editing: save it and read it back against the resume.
  const check = useCallback(async () => {
    if (!item?.letter) return;
    const paragraphs = [...document.querySelectorAll<HTMLElement>(".dk-lpage p[data-edit]")].map((p) => p.innerText.trim()).filter(Boolean);
    setReading(true);
    setError("");
    try {
      const res = await fetch(`/api/letters/${item.letter.id}/check`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paragraphs }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.sourced) throw new Error(data.error || "We couldn't read it back. Try again.");
      const row: LetterRow = { ...item.letter, content: data.content, sourced: data.sourced };
      setItems((list) => (list ? list.map((i) => (i.reportId === item.reportId ? { ...i, letter: row } : i)) : list));
      setEditing(false);
      track("letter_edited", {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setReading(false);
    }
  }, [item, setItems]);

  const pill = (() => {
    if (!item) return null;
    if (reading)
      return (
        <div className="dk-pane">
          <span className="dk-tx" aria-live="polite">
            <b className="dk-dots">Reading it against your resume</b>
            <small className="dk-hideP">Anything it doesn&apos;t back gets the red pen.</small>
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
    if (busy)
      return (
        <div className="dk-pane">
          <span className="dk-tx" aria-live="polite">
            <b className="dk-dots">Writing your letter</b>
            <small className="dk-hideP">From your resume&apos;s own lines, then read back against it.</small>
          </span>
          <div className="dk-progress" aria-hidden="true" />
        </div>
      );
    if (!letter || opts)
      return (
        <div className="dk-pane dk-opts">
          <div className="dk-rows">
            <div className="dk-r">
              <span>Tone</span>
              {TONES.map((t) => (
                <button key={t} type="button" aria-pressed={tone === t} onClick={() => setTone(t)}>
                  {cap(t)}
                </button>
              ))}
            </div>
            <div className="dk-r">
              <span>Length</span>
              {LENGTHS.map((l) => (
                <button key={l} type="button" aria-pressed={length === l} onClick={() => setLength(l)}>
                  {cap(l)}
                </button>
              ))}
            </div>
            {error && <small className="dk-err">{error}</small>}
          </div>
          {letter && (
            <button type="button" className="dk-x" onClick={() => setOpts(false)} aria-label="Keep this letter">
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" />
              </svg>
            </button>
          )}
          <button type="button" className="dk-btn" onClick={write}>
            {letter ? "Rewrite it" : "Write it"}
          </button>
        </div>
      );
    return (
      <div className="dk-pane">
        <span className="dk-tx">
          {!model?.sourced ? (
            <>
              <b>Written before sources.</b>
              <small className="dk-hideP">Rewrite it to see where each line comes from.</small>
            </>
          ) : model.reds ? (
            <>
              <b className="dk-err">
                {model.reds} {model.reds === 1 ? "line isn't" : "lines aren't"} on your resume.
              </b>
              <small className="dk-hideP">They&apos;ll read both. Cut it, or add it to your resume if it&apos;s true.</small>
            </>
          ) : (
            <>
              <b>Every line is from your resume.</b>
              <small className="dk-hideP">Click the page to edit it. {model.words} words.</small>
            </>
          )}
        </span>
        <button type="button" className="dk-btn dk-two dk-hideP" onClick={() => setOpts(true)}>
          Rewrite
        </button>
        <button type="button" className="dk-btn dk-two" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="dk-btn" onClick={pdf}>
          PDF
        </button>
      </div>
    );
  })();

  if (items && !items.length)
    return (
      <Shell current="letters">
        <div className="dk-inner">
          <h1 className="dk-say">
            No letters yet. <em>A letter comes free with each tailored resume.</em>
          </h1>
          <Link className="dk-btn dk-start" href="/jobs">
            Go to your jobs
          </Link>
        </div>
      </Shell>
    );

  return (
    <Shell current="letters" title={item ? `Letter · ${name}` : " "} narrow={narrow} className="dk-jobdesk dk-letters" pill={item ? <div className="dk-pill">{pill}</div> : null}>
      {items && item && (
        <div className="dk-work">
          <nav className="dk-rail dk-deck" aria-label="Your letters">
            {items.map((i) => (
              <button key={i.reportId} type="button" className="dk-leaf" aria-current={i === item ? "page" : undefined} onClick={() => open(i.reportId)}>
                {i.letter ? (
                  <Sheet>
                    <LetterDoc content={i.letter.content} name={i.cv?.contact?.name} />
                  </Sheet>
                ) : (
                  <span className="dk-slot" />
                )}
                <Band company={i.company} role={i.company ? i.role : ""} />
                <span>{i.letter ? shortDate(i.letter.created_at) : "Waiting"}</span>
              </button>
            ))}
          </nav>
          <div className="dk-pagebox" ref={boxRef}>
            {letter && !opts && !busy ? (
              <LetterPage
                key={`${letter.id}-${editing}`}
                editing={editing}
                onEdit={reading ? undefined : () => setEditing(true)}
                letter={letter} name={item.cv?.contact?.name} contact={item.cv ? contactLine(item.cv) : ""} date={longDate(letter.created_at)} narrow={narrow} label={`Your letter for ${name}`} />
            ) : (
              <div className="dk-slotpage">
                <div>
                  <b>Your letter for {name}</b>
                  <span>
                    {busy ? (
                      <>Every line from your resume, then read back against it.</>
                    ) : (
                      <>
                        Written from your tailored resume and this posting.
                        <br />
                        Pick a tone below. Free.
                      </>
                    )}
                  </span>
                </div>
              </div>
            )}
          </div>
          {letter && !opts && !busy && !narrow && !editing && <LetterMargin letter={letter} page={item.reportId} />}
        </div>
      )}
    </Shell>
  );
}
