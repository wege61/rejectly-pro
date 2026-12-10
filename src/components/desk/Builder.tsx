"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as RKeyboardEvent,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { ROUTES } from "@/lib/constants";
import { calculateDeterministicScore } from "@/lib/ats/deterministicScoring";
import { INK, cvLocale, formatDateRange, parseDateForSort, ruleColor } from "@/lib/pdf/cvLayout";
import { resumeText } from "@/lib/match/resumeText";
import type { GeneratedCV } from "@/types/cv";
import { Shell } from "./Shell";
import { DeskRoot } from "./Desk.styles";
import { PaperFonts } from "@/components/paper/PaperFix.styles";
import { Grade, PASS } from "./Paper";
import { useDeskFit } from "./MatchingView";

/*
 * The builder: no form, no steps. A resume page with pencil lines that say what goes where.
 * Click and type; what you see is the PDF. An ATS reads it as you write: when a line would trip
 * it, a red-pen note appears in the margin, tied to the line, once you've finished the line.
 * Fix it and the note is crossed out; the grade in the corner is re-circled.
 * The same page starts a resume from scratch (/cv/builder), edits one you built (?id=) and
 * edits your fixed resume (?fix=).
 */

type Look = "classic" | "modern" | "compact";
const LOOKS: { id: Look; label: string; theme: string }[] = [
  { id: "classic", label: "Classic", theme: INK },
  { id: "modern", label: "Modern", theme: "#1F4FD8" },
  { id: "compact", label: "Compact", theme: INK },
];
const DRAFT = "rj-builder-draft";
type Kind = "experience" | "projects" | "leadership" | "education" | "certifications";

export const blankCV = (): GeneratedCV => ({
  contact: { name: "", email: "", phone: "", location: "", linkedin: "" },
  summary: "",
  experience: [{ title: "", company: "", location: "", startDate: "", endDate: "", bullets: [""] }],
  education: [{ degree: "", institution: "", graduationDate: "" }],
  skills: { technical: [], soft: [] },
  projects: [],
  leadership: [],
  certifications: [],
  languages: [],
  isEntryLevel: true,
  themeColor: INK,
  language: "en",
});

/** The public builder opens on an example: an original person, not anyone real. */
const SAMPLE: GeneratedCV = {
  ...blankCV(),
  contact: { name: "Maya Chen", email: "maya.chen@mail.com", phone: "(555) 014-2290", location: "Lakeside, CA", linkedin: "linkedin.com/in/mayachen" },
  summary: "Economics graduate who helped build weekly sales reports in Tableau and cleaned 12,000 CRM records. Works in SQL, Python and Excel, and explains numbers to people who don't live in spreadsheets.",
  education: [{ degree: "B.S. Economics", institution: "Lakeside University", graduationDate: "May 2026", startDate: "" }],
  experience: [
    {
      title: "Data Analyst Intern",
      company: "Halden Analytics",
      location: "Lakeside, CA",
      startDate: "June 2026",
      endDate: "August 2026",
      bullets: ["Helped build weekly sales reports in Tableau for a team of 8", "Handled data entry for 12,000 CRM records and flagged duplicates for the sales team"],
    },
    {
      title: "Marketing Society Volunteer",
      company: "Lakeside University",
      location: "Lakeside, CA",
      startDate: "September 2024",
      endDate: "May 2026",
      bullets: ["Ran the society's social media accounts and planned the posting calendar"],
    },
  ],
  skills: { technical: ["SQL", "Python", "Tableau", "Excel"], soft: [] },
};
const PUBDRAFT = "rj-builder-public";

/** Start and end from one typed field: "June 2026 – August 2026", "2024 to Present", "May 2026". */
function splitDates(s: string): [string, string] {
  const parts = s.split(/\s+(?:[–—-]|to)\s+|\s*[–—]\s*/i).map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? [parts[0], parts.slice(1).join(" ")] : ["", parts[0] || ""];
}
const listOf = (s: string) =>
  s
    .split(/\s*[,•;]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);

/** The resume as it will print: blanks gone, entries in date order. */
export function cleanCV(cv: GeneratedCV): GeneratedCV {
  const t = (s?: string | null) => (s || "").trim();
  const byEnd = <T extends { startDate?: string | null; endDate?: string | null }>(a: T, b: T) => parseDateForSort(b.endDate || b.startDate) - parseDateForSort(a.endDate || a.startDate);
  const bl = (b?: string[]) => (b || []).map((x) => x.trim()).filter(Boolean);
  return {
    ...cv,
    contact: { ...cv.contact, name: t(cv.contact.name), email: t(cv.contact.email), phone: t(cv.contact.phone), location: t(cv.contact.location), linkedin: t(cv.contact.linkedin) },
    summary: t(cv.summary),
    experience: cv.experience.filter((e) => t(e.title) || t(e.company)).map((e) => ({ ...e, bullets: bl(e.bullets) })).sort(byEnd),
    projects: (cv.projects || []).filter((p) => t(p.name)).map((p) => ({ ...p, bullets: bl(p.bullets) })),
    leadership: (cv.leadership || []).filter((l) => t(l.title) || t(l.organization)).map((l) => ({ ...l, bullets: bl(l.bullets) })).sort(byEnd),
    education: cv.education.filter((e) => t(e.degree) || t(e.institution)),
    certifications: (cv.certifications || []).filter((c) => t(c.name)),
    languages: (cv.languages || []).filter((l) => t(l.language)),
  };
}

/* ---------------- the red pen: line by line, on what's finished ---------------- */

interface Note {
  k: string;
  b: string;
  s?: string;
  soft?: boolean;
}
const WEAK = /^(responsible for|helped (with|to)|worked on|assisted (with|in)|duties|tasks (included|were)|in charge of)\b/i;

function notesFor(cv: GeneratedCV): Note[] {
  const out: Note[] = [];
  if (!cv.contact.name.trim()) return out;
  if (!cv.contact.email.trim()) out.push({ k: "contact", b: "Add an email an ATS can read.", s: "Here in the body, not in a header." });
  const entries: [Kind, { title?: string; name?: string; startDate?: string; endDate?: string; bullets?: string[] }[]][] = [
    ["experience", cv.experience],
    ["projects", cv.projects || []],
    ["leadership", cv.leadership || []],
  ];
  let anyBullet = false;
  let anyNumber = false;
  let firstBullet = "";
  entries.forEach(([kind, list]) =>
    list.forEach((e, i) => {
      if (kind !== "projects" && (e.title || "").trim() && !(e.startDate || "").trim() && !(e.endDate || "").trim())
        out.push({ k: `${kind}.${i}.dates`, b: "Add dates.", s: "An ATS sorts your jobs by them. Month and year is enough." });
      (e.bullets || []).forEach((b, j) => {
        const v = b.trim();
        if (!v) return;
        anyBullet = true;
        firstBullet ||= `${kind}.${i}.bullets.${j}`;
        if (/\d/.test(v)) anyNumber = true;
        if (WEAK.test(v)) out.push({ k: `${kind}.${i}.bullets.${j}`, b: "Start with what you did.", s: "“Handled”, “Built”, “Ran”. Not what you were given." });
        else if (v.length > 220) out.push({ k: `${kind}.${i}.bullets.${j}`, b: "Split it in two.", s: "One thing per line, short enough to scan." });
      });
    })
  );
  cv.education.forEach((e, i) => {
    if ((e.degree || "").trim() && !(e.graduationDate || "").trim()) out.push({ k: `education.${i}.dates`, b: "Add when you graduate.", s: "“May 2026” reads as done. Nothing reads as unfinished." });
  });
  if (anyBullet && !cv.skills.technical.length) out.push({ k: "skills", b: "List your skills on one line.", s: "Commas are fine. No table, no bars." });
  if (anyBullet && !anyNumber && firstBullet) out.push({ k: firstBullet, b: "A number makes a line stick.", s: "Only if you have one.", soft: true });
  return out;
}

/* ---------------- one place to write ---------------- */

function Ed({
  value,
  ph,
  k,
  onChange,
  onDone,
  onEnter,
  onEmptyBack,
  cls = "",
  block,
  bad,
}: {
  value: string;
  ph: string;
  /** Its key: data-p, so a new line can be focused. */
  k: string;
  onChange: (v: string) => void;
  onDone?: () => void;
  onEnter?: () => void;
  onEmptyBack?: () => void;
  cls?: string;
  block?: boolean;
  bad?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== value) el.textContent = value;
  }, [value]);
  const key = (e: RKeyboardEvent<HTMLSpanElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (onEnter) onEnter();
      else ref.current?.blur();
    } else if (e.key === "Backspace" && onEmptyBack && !ref.current?.textContent) {
      e.preventDefault();
      onEmptyBack();
    } else if (e.key === "Escape") ref.current?.blur();
  };
  return (
    <span
      ref={ref}
      className={`dk-e ${block ? "dk-eb" : ""} ${bad ? "dk-bad" : ""} ${cls}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={ph}
      data-ph={ph}
      data-p={k}
      spellCheck
      onInput={(e) => onChange((e.currentTarget.textContent || "").replace(/\n/g, " "))}
      onBlur={() => {
        const el = ref.current;
        if (el && el.textContent !== el.textContent?.trim()) {
          el.textContent = (el.textContent || "").trim();
          onChange(el.textContent);
        }
        onDone?.();
      }}
      onKeyDown={key}
      onPaste={(e) => {
        e.preventDefault();
        document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s*\n\s*/g, " "));
      }}
    />
  );
}

/* ---------------- loading and saving ---------------- */

type Source = { kind: "new" } | { kind: "built"; docId: string } | { kind: "fix"; fixId: string };

function useStart(pub: boolean): { cv: GeneratedCV | null; source: Source; missing: boolean; sample: boolean } {
  const { user } = useAuth();
  const [state, setState] = useState<{ cv: GeneratedCV | null; source: Source; missing: boolean; sample: boolean }>({ cv: null, source: { kind: "new" }, missing: false, sample: false });
  useEffect(() => {
    if (pub) {
      // The free builder: your draft in this browser, or the example.
      let draft: GeneratedCV | null = null;
      try {
        const v = JSON.parse(localStorage.getItem(PUBDRAFT) || "null");
        draft = v && v.contact ? v : null;
      } catch {
        draft = null;
      }
      setState({ cv: fill(draft || SAMPLE), source: { kind: "new" }, missing: false, sample: !draft });
      return;
    }
    if (!user) return;
    const q = new URLSearchParams(window.location.search);
    const id = q.get("id");
    const fix = q.get("fix");
    const supabase = createClient();
    const parse = (t?: string | null) => {
      try {
        const v = t ? JSON.parse(t) : null;
        return v && v.contact ? (v as GeneratedCV) : null;
      } catch {
        return null;
      }
    };
    (async () => {
      if (fix) {
        const { data } = await supabase.from("optimized_cvs").select("text").eq("id", fix).eq("user_id", user.id).maybeSingle();
        const cv = parse(data?.text);
        return setState({ cv: cv ? fill(cv) : blankCV(), source: cv ? { kind: "fix", fixId: fix } : { kind: "new" }, missing: !cv, sample: false });
      }
      if (id) {
        const [{ data: doc }, { data: built }] = await Promise.all([
          supabase.from("documents").select("text").eq("id", id).eq("user_id", user.id).maybeSingle(),
          supabase.from("optimized_cvs").select("text").eq("user_id", user.id).eq("source", "builder").eq("original_cv_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        // Resumes built before keep their structure in the document itself.
        const cv = parse(built?.text) || parse(doc?.text);
        return setState({ cv: cv ? fill(cv) : blankCV(), source: cv ? { kind: "built", docId: id } : { kind: "new" }, missing: !cv, sample: false });
      }
      const draft = parse(localStorage.getItem(DRAFT));
      setState({ cv: draft ? fill(draft) : blankCV(), source: { kind: "new" }, missing: false, sample: false });
    })();
  }, [user, pub]);
  return state;
}

/** Every section ready to write in: a loaded resume gets its pencil lines back. */
function fill(cv: GeneratedCV): GeneratedCV {
  const b = blankCV();
  return {
    ...b,
    ...cv,
    contact: { ...b.contact, ...cv.contact },
    experience: cv.experience?.length ? cv.experience.map((e) => ({ ...e, bullets: e.bullets?.length ? e.bullets : [""] })) : b.experience,
    education: cv.education?.length ? cv.education : b.education,
    skills: { technical: cv.skills?.technical || [], soft: cv.skills?.soft || [] },
    projects: (cv.projects || []).map((p) => ({ ...p, bullets: p.bullets?.length ? p.bullets : [""] })),
    leadership: (cv.leadership || []).map((l) => ({ ...l, bullets: l.bullets?.length ? l.bullets : [""] })),
    certifications: cv.certifications || [],
    languages: cv.languages || [],
  };
}

/* ---------------- the page ---------------- */

/** The free builder's frame: the desk without the app around it. */
function PublicShell({ narrow, pill, children }: { narrow: boolean; pill: ReactNode; children: ReactNode }) {
  const { user } = useAuth();
  return (
    <DeskRoot className={`${narrow ? "dk-narrow" : ""} dk-jobdesk dk-onejob dk-builder dk-pub`}>
      <PaperFonts />
      <header className="dk-bar">
        <Link className="dk-mark" href="/">
          Rejectly<i aria-hidden="true" />
        </Link>
        <span className="dk-pubt">Resume builder · Free</span>
        <span className="dk-me">
          {user ? (
            <Link className="dk-cr" href={ROUTES.APP.DASHBOARD}>
              Your desk ›
            </Link>
          ) : (
            <Link className="dk-cr" href={`${ROUTES.AUTH.LOGIN}?redirect=${encodeURIComponent(ROUTES.PUBLIC.CV_BUILDER)}`}>
              Sign in
            </Link>
          )}
        </span>
      </header>
      <main className="dk-desk" id="dk-desk">
        {children}
      </main>
      {pill}
    </DeskRoot>
  );
}

export function Builder({ pub = false }: { pub?: boolean }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const start = useStart(pub);
  const { narrow, pz } = useDeskFit();
  const [cv, setCv] = useState<GeneratedCV | null>(null);
  const [done, setDone] = useState<GeneratedCV | null>(null);
  const [crossed, setCrossed] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [focusNext, setFocusNext] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const [adding, setAdding] = useState(false);
  const workRef = useRef<HTMLDivElement>(null);
  const margRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const source = start.source;

  useEffect(() => {
    if (start.cv && !cv) {
      setCv(start.cv);
      setDone(start.cv);
    }
  }, [start.cv, cv]);

  /* the grade follows every keystroke; the red pen waits for the line to be finished */
  const live = useDeferredValue(cv);
  const score = useMemo(() => {
    if (!live || !live.contact.name.trim()) return null;
    return calculateDeterministicScore(resumeText(cleanCV(live))).overallScore;
  }, [live]);
  const lastScore = useRef<number | null>(null);
  useEffect(() => {
    if (score != null && lastScore.current != null && score !== lastScore.current) setAgain((n) => n + 1);
    lastScore.current = score;
  }, [score]);
  const notes = useMemo(() => (done ? notesFor(done) : []), [done]);
  const prevNotes = useRef<Note[]>([]);
  useEffect(() => {
    const gone = prevNotes.current.filter((p) => !p.soft && !notes.some((n) => n.k === p.k));
    if (gone.length) setCrossed((c) => ({ ...c, ...Object.fromEntries(gone.map((g) => [g.k, g.b])) }));
    setCrossed((c) => {
      const back = Object.keys(c).filter((k) => notes.some((n) => n.k === k));
      if (!back.length) return c;
      const next = { ...c };
      back.forEach((k) => delete next[k]);
      return next;
    });
    prevNotes.current = notes;
  }, [notes]);
  const hard = notes.filter((n) => !n.soft);

  const edit = useCallback((f: (c: GeneratedCV) => GeneratedCV) => {
    setCv((c) => (c ? f(structuredClone(c)) : c));
    setDirty(true);
    setSaved(false);
    setError("");
  }, []);
  const cvRef = useRef(cv);
  useEffect(() => {
    cvRef.current = cv;
  }, [cv]);
  const commit = useCallback(() => setTimeout(() => setDone(cvRef.current), 0), []);

  /* a draft survives a refresh; an unsaved page asks before it's left */
  useEffect(() => {
    if (!cv || !dirty) return;
    if (source.kind === "new") {
      // A new resume is kept in this browser as you write: nothing to warn about.
      localStorage.setItem(pub ? PUBDRAFT : DRAFT, JSON.stringify(cv));
      return;
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [cv, dirty, source.kind, pub]);

  useLayoutEffect(() => {
    if (!focusNext) return;
    const el = document.querySelector<HTMLElement>(`[data-p="${CSS.escape(focusNext)}"]`);
    if (el) {
      el.focus();
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
      const s = window.getSelection();
      s?.removeAllRanges();
      s?.addRange(r);
    }
    setFocusNext(null);
  }, [focusNext]);

  /* the margin: red notes level with their lines, a thread to each */
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const marg = margRef.current;
    const work = workRef.current;
    if (!svg) return;
    svg.innerHTML = "";
    if (!marg || !work || narrow || !cv) return;
    let on = true;
    const place = () => {
      if (!on) return;
      const W = work.getBoundingClientRect();
      const M = marg.getBoundingClientRect();
      const head = marg.querySelector<HTMLElement>(".dk-verdict");
      let last = head ? head.offsetTop + head.offsetHeight + 30 : 0;
      const items = [...marg.querySelectorAll<HTMLElement>("[data-to]")]
        .map((el) => ({ el, t: work.querySelector<HTMLElement>(`[data-k="${CSS.escape(el.dataset.to!)}"]`) }))
        .filter((x): x is { el: HTMLElement; t: HTMLElement } => !!x.t)
        .map((x) => ({ ...x, r: x.t.getBoundingClientRect() }))
        .sort((a, b) => a.r.top - b.r.top);
      let out = "";
      items.forEach(({ el, r }) => {
        const y = Math.max(r.top - M.top + Math.min(r.height, 22) / 2 - 11, last);
        el.style.top = `${y}px`;
        last = y + el.offsetHeight + 16;
      });
      items.forEach(({ el, r }) => {
        if (el.classList.contains("dk-crossed")) return;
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
        out += `<g class="${el.classList.contains("dk-soft") ? "dk-soft" : ""}"><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + c).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - c).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="2.2"/></g>`;
      });
      marg.style.minHeight = `${last}px`;
      svg.innerHTML = out;
    };
    place();
    document.fonts?.ready.then(place);
    const ro = new ResizeObserver(place);
    ro.observe(work);
    return () => {
      on = false;
      ro.disconnect();
    };
  }, [narrow, notes, crossed, pz, cv]);

  const look: Look = cv?.themeColor === LOOKS[1].theme ? "modern" : cv?.density === "compact" ? "compact" : "classic";
  const setLook = (l: Look) =>
    edit((c) => {
      c.themeColor = LOOKS.find((x) => x.id === l)!.theme;
      c.density = l === "compact" ? "compact" : undefined;
      return c;
    });

  const save = async () => {
    if (!cv) return;
    setBusy("save");
    setError("");
    const res = await fetch("/api/cv-builder/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cv: cleanCV(cv), id: source.kind === "built" ? source.docId : undefined, fix: source.kind === "fix" ? source.fixId : undefined }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setError(body.error || "It didn't save. Try again.");
    track("resume_built", { kind: source.kind });
    setDirty(false);
    setSaved(true);
    if (source.kind === "new" && !pub) {
      localStorage.removeItem(DRAFT);
      if (body.document?.id) window.history.replaceState({}, "", `/cv/builder?id=${body.document.id}`);
    }
  };
  /* the free builder: the PDF needs a free account; signup brings you back and it downloads */
  const sample = start.sample && !dirty;
  const askAccount = () => {
    if (cv) localStorage.setItem(PUBDRAFT, JSON.stringify(cv));
    window.location.href = `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(`${ROUTES.PUBLIC.CV_BUILDER}?download=1`)}`;
  };
  const back = useRef(false);
  useEffect(() => {
    if (!pub || loading || !user || !cv || back.current) return;
    if (new URLSearchParams(window.location.search).get("download") !== "1") return;
    back.current = true;
    window.history.replaceState({}, "", ROUTES.PUBLIC.CV_BUILDER);
    save().then(download);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pub, loading, user, cv]);
  const startEmpty = () => {
    const b = blankCV();
    setCv(b);
    setDone(b);
    setCrossed({});
    setDirty(true);
    setFocusNext("contact.name");
  };
  const download = async () => {
    if (!cv) return;
    setBusy("pdf");
    const c = cleanCV(cv);
    const { generateCVPDF } = await import("@/lib/pdf/cvGenerator");
    const who = (c.contact.name || "Resume").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "_");
    (await generateCVPDF({ ...c, themeColor: c.themeColor || INK })).save(`${who}_Resume.pdf`);
    setBusy("");
    track("resume_downloaded", { from: "builder" });
  };

  if (!cv) return pub ? <PublicShell narrow={narrow} pill={null}>{null}</PublicShell> : <Shell current="resumes">{null}</Shell>;

  /* ---------------- writing on the page ---------------- */
  const { L } = cvLocale(cv);
  const noteAt = new Map<string, Note[]>();
  notes.forEach((n) => noteAt.set(n.k, [...(noteAt.get(n.k) || []), n]));
  const isBad = (k: string) => (noteAt.get(k) || []).some((n) => !n.soft);
  const inline = (k: string) =>
    narrow && noteAt.has(k) ? (
      <div className={`dk-they ${noteAt.get(k)!.some((n) => !n.soft) ? "dk-redn" : "dk-pnote"}`}>
        {noteAt.get(k)!.map((n) => (
          <span key={n.b}>{n.b}</span>
        ))}
      </div>
    ) : null;
  const H = (text: string) => <div className="dk-dh">{text.toLocaleUpperCase(cv.language || "en")}</div>;
  const add = (label: string, onClick: () => void) => (
    <button type="button" className="dk-add2" onClick={onClick}>
      {label}
    </button>
  );

  const bullets = (kind: "experience" | "projects" | "leadership", i: number, list: string[]) => (
    <ul>
      {list.map((b, j) => {
        const k = `${kind}.${i}.bullets.${j}`;
        return (
          <Fragment key={j}>
            {inline(k) && <li className="dk-pre">{inline(k)}</li>}
            <li data-k={k}>
              <Ed
                k={k}
                value={b}
                ph="What you did, with a number if you have one"
                bad={isBad(k)}
                block
                onChange={(v) =>
                  edit((c) => {
                    c[kind]![i].bullets![j] = v;
                    return c;
                  })
                }
                onDone={commit}
                onEnter={() => {
                  edit((c) => {
                    c[kind]![i].bullets!.splice(j + 1, 0, "");
                    return c;
                  });
                  setFocusNext(`${kind}.${i}.bullets.${j + 1}`);
                  commit();
                }}
                onEmptyBack={
                  list.length > 1
                    ? () => {
                        edit((c) => {
                          c[kind]![i].bullets!.splice(j, 1);
                          return c;
                        });
                        setFocusNext(`${kind}.${i}.bullets.${Math.max(0, j - 1)}`);
                      }
                    : undefined
                }
              />
            </li>
          </Fragment>
        );
      })}
      <li className="dk-addli">
        {add("Add a line", () => {
          edit((c) => {
            c[kind]![i].bullets = [...(c[kind]![i].bullets || []), ""];
            return c;
          });
          setFocusNext(`${kind}.${i}.bullets.${list.length}`);
        })}
      </li>
    </ul>
  );

  const dates = (kind: Kind, i: number, start: string, end: string, ph: string) => {
    const k = `${kind}.${i}.dates`;
    return (
      <Ed
        k={k}
        value={formatDateRange(start, end)}
        ph={ph}
        cls="dk-edate"
        onChange={(v) =>
          edit((c) => {
            const [s, e] = splitDates(v);
            if (kind === "education") {
              c.education[i].startDate = s;
              c.education[i].graduationDate = e;
            } else if (kind === "certifications") c.certifications![i].date = v.trim();
            else {
              const x = c[kind]![i] as { startDate?: string; endDate?: string };
              x.startDate = s;
              x.endDate = e;
            }
            return c;
          })
        }
        onDone={commit}
      />
    );
  };
  const field = <T,>(k: string, value: string, ph: string, set: (c: GeneratedCV, v: string) => T, extra?: Partial<Parameters<typeof Ed>[0]>) => (
    <Ed
      k={k}
      value={value}
      ph={ph}
      onChange={(v) =>
        edit((c) => {
          set(c, v);
          return c;
        })
      }
      onDone={commit}
      {...extra}
    />
  );
  const remove = (kind: Kind, i: number) =>
    add("Remove", () =>
      edit((c) => {
        (c[kind] as unknown[]).splice(i, 1);
        if (kind === "experience" && !c.experience.length) c.experience = blankCV().experience;
        if (kind === "education" && !c.education.length) c.education = blankCV().education;
        return c;
      })
    );

  const sections: Record<string, ReactNode> = {
    experience: (
      <section key="experience">
        {H((cv.projects || []).length && !cv.isEntryLevel ? L.experience : L.experience_only)}
        {cv.experience.map((e, i) => (
          <div className="dk-ent" key={i}>
            {inline(`experience.${i}.dates`)}
            <div className="dk-row" data-k={`experience.${i}.dates`}>
              <b>{field(`experience.${i}.title`, e.title, "Job title", (c, v) => (c.experience[i].title = v))}</b>
              <span>{dates("experience", i, e.startDate, e.endDate, "Month Year – Month Year")}</span>
            </div>
            <div className="dk-sub dk-bold">
              {field(`experience.${i}.company`, e.company, "Company", (c, v) => (c.experience[i].company = v))}
              <i className="dk-sep" />
              {field(`experience.${i}.location`, e.location, "City, State", (c, v) => (c.experience[i].location = v))}
            </div>
            {bullets("experience", i, e.bullets)}
            {cv.experience.length > 1 && <div className="dk-entx">{remove("experience", i)}</div>}
          </div>
        ))}
        {add("Add a job, internship or project", () => {
          edit((c) => {
            c.experience.push({ title: "", company: "", location: "", startDate: "", endDate: "", bullets: [""] });
            return c;
          });
          setFocusNext(`experience.${cv.experience.length}.title`);
        })}
      </section>
    ),
    projects: (cv.projects || []).length ? (
      <section key="projects">
        {!(!cv.isEntryLevel && cv.experience.some((e) => e.title || e.company)) && H(L.projects)}
        {cv.projects!.map((p, i) => (
          <div className="dk-ent" key={i}>
            <div className="dk-row" data-k={`projects.${i}.dates`}>
              <b>{field(`projects.${i}.name`, p.name, "Project", (c, v) => (c.projects![i].name = v))}</b>
              <span>{dates("projects", i, p.startDate || "", p.endDate || "", "When (optional)")}</span>
            </div>
            <div className="dk-sub dk-bold">
              {field(`projects.${i}.role`, p.role || "", "Your role", (c, v) => (c.projects![i].role = v))}
              <i className="dk-sep" />
              {field(`projects.${i}.url`, p.url || "", "Link (optional)", (c, v) => (c.projects![i].url = v))}
            </div>
            {bullets("projects", i, p.bullets || [""])}
            <div className="dk-entx">{remove("projects", i)}</div>
          </div>
        ))}
      </section>
    ) : null,
    leadership: (cv.leadership || []).length ? (
      <section key="leadership">
        {H(L.leadership)}
        {cv.leadership!.map((l, i) => (
          <div className="dk-ent" key={i}>
            {inline(`leadership.${i}.dates`)}
            <div className="dk-row" data-k={`leadership.${i}.dates`}>
              <b>{field(`leadership.${i}.title`, l.title, "Role", (c, v) => (c.leadership![i].title = v))}</b>
              <span>{dates("leadership", i, l.startDate, l.endDate, "Month Year – Month Year")}</span>
            </div>
            <div className="dk-sub dk-bold">
              {field(`leadership.${i}.organization`, l.organization, "Organization", (c, v) => (c.leadership![i].organization = v))}
              <i className="dk-sep" />
              {field(`leadership.${i}.location`, l.location || "", "City (optional)", (c, v) => (c.leadership![i].location = v))}
            </div>
            {bullets("leadership", i, l.bullets)}
            <div className="dk-entx">{remove("leadership", i)}</div>
          </div>
        ))}
      </section>
    ) : null,
    education: (
      <section key="education">
        {H(L.education)}
        {cv.education.map((e, i) => (
          <div className="dk-ent dk-edu" key={i}>
            {inline(`education.${i}.dates`)}
            <div className="dk-row" data-k={`education.${i}.dates`}>
              <b>{field(`education.${i}.degree`, [e.degree, e.fieldOfStudy].filter(Boolean).join(", "), "Degree and field", (c, v) => ((c.education[i].degree = v), (c.education[i].fieldOfStudy = "")))}</b>
              <span>{dates("education", i, e.startDate || "", e.graduationDate || "", "Month Year")}</span>
            </div>
            <div className="dk-sub">
              {field(`education.${i}.institution`, [e.institution, e.location].filter(Boolean).join(", "), "School", (c, v) => ((c.education[i].institution = v), (c.education[i].location = "")))}
            </div>
            {(e.details || "") !== "" && <div className="dk-details">{field(`education.${i}.details`, e.details || "", "Honors, GPA, coursework (optional)", (c, v) => (c.education[i].details = v))}</div>}
            {cv.education.length > 1 && <div className="dk-entx">{remove("education", i)}</div>}
          </div>
        ))}
        {add("Add a school", () => {
          edit((c) => {
            c.education.push({ degree: "", institution: "", graduationDate: "" });
            return c;
          });
          setFocusNext(`education.${cv.education.length}.degree`);
        })}
      </section>
    ),
    certifications: (cv.certifications || []).length ? (
      <section key="certifications">
        {H(L.certifications)}
        {cv.certifications!.map((x, i) => (
          <div className="dk-ent" key={i}>
            <div className="dk-row">
              <b>{field(`certifications.${i}.name`, x.name, "Certification", (c, v) => (c.certifications![i].name = v))}</b>
              <span>{dates("certifications", i, "", x.date || "", "Month Year")}</span>
            </div>
            <div className="dk-sub">{field(`certifications.${i}.issuer`, x.issuer || "", "Who gave it", (c, v) => (c.certifications![i].issuer = v))}</div>
            <div className="dk-entx">{remove("certifications", i)}</div>
          </div>
        ))}
      </section>
    ) : null,
    skills: (
      <section key="skills">
        {H(L.skills)}
        {inline("skills")}
        <div className="dk-para" data-k="skills">
          {field("skills", cv.skills.technical.join(", "), "SQL, Python, Excel… the way job posts word them", (c, v) => (c.skills.technical = listOf(v)), { block: true })}
        </div>
      </section>
    ),
    languages: (cv.languages || []).length ? (
      <section key="languages">
        {H(L.languages)}
        <div className="dk-para">
          {field(
            "languages",
            cv.languages!.map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language)).join(", "),
            "Spanish (fluent), French (basic)",
            (c, v) =>
              (c.languages = listOf(v).map((x) => {
                const m = x.match(/^(.*?)\s*\((.*)\)\s*$/);
                return m ? { language: m[1], proficiency: m[2] } : { language: x, proficiency: "" };
              })),
            { block: true }
          )}
        </div>
      </section>
    ) : null,
  };
  const order = cv.isEntryLevel
    ? ["education", "projects", "experience", "leadership", "certifications", "skills", "languages"]
    : ["experience", "projects", "education", "certifications", "leadership", "skills", "languages"];
  const extra = [
    !(cv.projects || []).length && { id: "projects", label: "Projects" },
    !(cv.leadership || []).length && { id: "leadership", label: "Volunteering and leadership" },
    !(cv.certifications || []).length && { id: "certifications", label: "Certifications" },
    !(cv.languages || []).length && { id: "languages", label: "Languages" },
  ].filter(Boolean) as { id: string; label: string }[];
  const addSection = (id: string) => {
    edit((c) => {
      if (id === "projects") c.projects = [{ name: "", role: "", url: "", startDate: "", endDate: "", bullets: [""] }];
      if (id === "leadership") c.leadership = [{ title: "", organization: "", location: "", startDate: "", endDate: "", bullets: [""] }];
      if (id === "certifications") c.certifications = [{ name: "", issuer: "", date: "" }];
      if (id === "languages") c.languages = [{ language: "", proficiency: "" }];
      return c;
    });
    setAdding(false);
    setFocusNext(id === "languages" ? "languages" : id === "projects" ? "projects.0.name" : id === "leadership" ? "leadership.0.title" : "certifications.0.name");
  };

  const theme = cv.themeColor || INK;
  const page = (
    <article className={`dk-page dk-bpage ${look === "compact" ? "dk-compact" : ""}`} aria-label="Your resume, on the page">
      <span className="dk-gbtn" aria-hidden="true" key={again}>
        <Grade value={score} size="lg" className={score == null ? "dk-pencil" : ""} />
      </span>
      <div className="dk-doc dk-bdoc" style={{ "--theme": theme, "--rule": ruleColor(theme) } as CSSProperties}>
        <div className="dk-nm">{field("contact.name", cv.contact.name, "Your name", (c, v) => (c.contact.name = v), { cls: "dk-ename" })}</div>
        <div className="dk-ct" data-k="contact">
          {field("contact.email", cv.contact.email, "Email", (c, v) => (c.contact.email = v))}
          <i className="dk-sep" />
          {field("contact.phone", cv.contact.phone, "Phone", (c, v) => (c.contact.phone = v))}
          <i className="dk-sep" />
          {field("contact.location", cv.contact.location, "City, State", (c, v) => (c.contact.location = v))}
          <i className="dk-sep" />
          {field("contact.linkedin", cv.contact.linkedin || "", "LinkedIn (optional)", (c, v) => (c.contact.linkedin = v))}
        </div>
        {inline("contact")}
        <div className="dk-dv" />
        <section>
          {H(L.summary)}
          <div className="dk-para dk-summary">{field("summary", cv.summary, "Two lines about what you do. Write it last, from your best lines below.", (c, v) => (c.summary = v), { block: true })}</div>
        </section>
        {order.map((s) => sections[s])}
        {extra.length > 0 && (
          <div className="dk-addsec">
            {adding ? (
              <>
                {extra.map((x) => (
                  <Fragment key={x.id}>{add(x.label, () => addSection(x.id))}</Fragment>
                ))}
                <button type="button" className="dk-add2 dk-nox" onClick={() => setAdding(false)}>
                  Never mind
                </button>
              </>
            ) : (
              add(`Add a section: ${extra.map((x) => x.label.toLowerCase().replace("volunteering and leadership", "volunteering")).join(", ")}`, () => setAdding(true))
            )}
          </div>
        )}
      </div>
    </article>
  );

  /* ---------------- the margin and the pill ---------------- */
  const named = !!cv.contact.name.trim();
  const NUM = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
  const title = sample ? (
    "This is Maya's. Make it yours."
  ) : !named ? (
    source.kind === "fix" ? "Your resume, on the page." : "Write on the page."
  ) : hard.length ? (
    hard.length === 1 ? (
      "One thing an ATS would trip on."
    ) : (
      `${NUM[Math.min(hard.length, 7)] || hard.length} things an ATS would trip on.`
    )
  ) : (
    <>
      <span className={score != null && score >= PASS ? "dk-ok" : ""}>{score}.</span> An ATS reads all of it.
    </>
  );
  const sub = sample
    ? "Click any line and type over it. An ATS reads it as you go: the red pen shows where it would trip, and the grade is the same 19 checks as our free scan. No account until you download."
    : !named
    ? "Click any pencil line and type. An ATS reads it as you go; the red pen tells you where it would trip."
    : hard.length
      ? "Each one is tied to its line. Fix it and the note is crossed out."
      : "What you see is the PDF.";

  const pill = (() => {
    if (busy === "save")
      return (
        <div className="dk-pane" aria-live="polite">
          <span className="dk-tx">
            <b className="dk-dots">Saving</b>
          </span>
          <div className="dk-progress" aria-hidden="true" />
        </div>
      );
    if (saved)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>{source.kind === "fix" ? "Saved. Your fixed resume is updated." : "Saved. It's your base resume now."}</b>
            <small className="dk-hideP">Every job you paste is matched with it.</small>
          </span>
          <Link className="dk-btn dk-two dk-hideP" href={ROUTES.APP.CV}>
            See it
          </Link>
          <Link className="dk-btn" href={ROUTES.APP.JOBS}>
            Paste a job
          </Link>
        </div>
      );
    if (sample)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Maya&apos;s resume, {score}.</b>
            <small className="dk-hideP">Type over it, or start from a blank page.</small>
          </span>
          <button type="button" className="dk-btn" onClick={startEmpty}>
            Start empty
          </button>
        </div>
      );
    if (pub && !named)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>Start with your name.</b>
            <small className="dk-hideP">It saves in this browser as you go.</small>
          </span>
        </div>
      );
    if (pub && !user)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>{hard.length ? `${score ?? "…"} so far.` : `${score ?? "…"}. Ready.`}</b>
            <small className="dk-hideP">The PDF needs a free account. It keeps your resume too.</small>
          </span>
          <button type="button" className="dk-btn" onClick={askAccount}>
            Download
          </button>
        </div>
      );
    if (!named)
      return (
        <div className="dk-pane">
          <span className="dk-tx">
            <b>{start.missing ? "That resume isn't here any more." : "Start with your name."}</b>
            <small className="dk-hideP">Or drop the resume you have and we read it the way an ATS does.</small>
          </span>
          <button type="button" className="dk-btn dk-two" onClick={() => router.push(`${ROUTES.APP.CV}?add=1`)}>
            Upload instead
          </button>
        </div>
      );
    return (
      <div className="dk-pane">
        <span className="dk-tx">
          {error ? (
            <b className="dk-err">{error}</b>
          ) : (
            <b>{hard.length ? `${score ?? "…"} so far.` : `${score ?? "…"}. Ready.`}</b>
          )}
          <small className="dk-hideP">
            {hard.length ? `${hard.length} red ${hard.length === 1 ? "note" : "notes"} ${narrow ? "on the page" : "in the margin"}. Fix them, or save it as it is.` : dirty || source.kind === "new" ? "What you see is the PDF." : "Saved. What you see is the PDF."}
          </small>
        </span>
        <button type="button" className="dk-btn dk-two dk-hideP" onClick={download} disabled={busy === "pdf"}>
          {busy === "pdf" ? "Making it…" : "Download"}
        </button>
        <button type="button" className="dk-btn" onClick={save} disabled={!dirty && source.kind !== "new"}>
          Save
        </button>
      </div>
    );
  })();

  const looks = (
    <div className={narrow ? "dk-looksrow" : "dk-looks"} role="group" aria-label="How it looks">
      {LOOKS.map((l) => (
        <button key={l.id} type="button" aria-pressed={look === l.id} onClick={() => setLook(l.id)}>
          <span className={`dk-lpg dk-l-${l.id}`} aria-hidden="true">
            <i className="dk-lh" />
            <i />
            <i className="dk-ls" />
            <i />
            <i style={{ width: "80%" }} />
            <i className="dk-ls" />
            <i />
            <i style={{ width: "70%" }} />
            {l.id === "compact" && (
              <>
                <i />
                <i style={{ width: "60%" }} />
                <i className="dk-ls" />
                <i />
              </>
            )}
          </span>
          {l.label}
        </button>
      ))}
    </div>
  );

  const body = (
      <div className={`dk-one ${narrow ? "dk-n" : ""}`} ref={workRef}>
        <aside className="dk-marg dk-redm" ref={margRef} aria-label="What an ATS would trip on">
          <div className="dk-verdict">
            <h2>{title}</h2>
            <p className="dk-vsub">{sub}</p>
          </div>
          {!narrow && (
            <>
              {notes.map((n) => (
                <div key={`${n.k}-${n.b}`} className={`dk-fn ${n.soft ? "dk-soft" : "dk-pen"}`} data-to={n.k}>
                  <b>{n.b}</b>
                  {n.s && <small>{n.s}</small>}
                </div>
              ))}
              {Object.entries(crossed).map(([k, b]) => (
                <div key={`x-${k}`} className="dk-fn dk-pen dk-crossed" data-to={k}>
                  <b>{b}</b>
                </div>
              ))}
            </>
          )}
        </aside>
        {narrow && looks}
        <div className="dk-stk">
          {!narrow && looks}
          <div className="dk-zoom" style={narrow ? undefined : { zoom: pz }}>
            <div className="dk-front">{page}</div>
          </div>
        </div>
        <svg className="dk-threads dk-redt" ref={svgRef} aria-hidden="true" />
      </div>
  );
  return pub ? (
    <PublicShell narrow={narrow} pill={<div className="dk-pill">{pill}</div>}>
      {body}
    </PublicShell>
  ) : (
    <Shell current="resumes" narrow={narrow} back={narrow ? undefined : { href: ROUTES.APP.CV, label: "Resumes" }} className="dk-jobdesk dk-onejob dk-builder" pill={<div className="dk-pill">{pill}</div>}>
      {body}
    </Shell>
  );
}