"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import styled from "styled-components";
import { useAuth } from "@/hooks/useAuth";
import { track } from "@/lib/analytics";
import { PRICING, ROUTES } from "@/lib/constants";
import { downloadResume } from "@/components/desk/download";
import { readResume } from "@/lib/builder/readResume";
import { EX, EXTRAS, HINT, asSheet, blankEntry, blankSheet, fromCV, noteId, rules, toCV, type Entry, type Note, type Sheet } from "@/lib/builder/sheet";
import type { GeneratedCV } from "@/types/cv";
import { rough } from "../kit";
import { PillText, Shell } from "../Shell";

/*
 * /cv-builder. The page is the tool: no form, no steps, no looks to choose. It opens empty with
 * the cursor in the name and Maya's resume written in grey on every line; type over the grey.
 * Drop your old resume anywhere and the page fills. It always fits one page. An ATS reads each
 * line once you've finished it: what it would trip on is a red-pen note in the margin, tied to
 * the line, crossed out when fixed. The PDF is free, with no account and no watermark; the paid
 * step is fitting the resume to a job.
 */

const KEY = "rj-builder-page";
const OLD = "rj-builder-public";
/** The PDF's page (A4) at 96 dpi: the sheet on screen is the same size. */
const W = 794;
const H = 1123;

const Root = styled(Shell)`
.bd { position: relative; max-width: 1240px; margin: 0 auto; padding: 96px 32px 170px; display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 48px; align-items: start; }
.marg { position: relative; min-height: 100%; }
.marg .head { padding-top: 18px; }
.marg h1 { margin: 0 0 16px; font: 700 34px/1.08 var(--ui); letter-spacing: -.035em; animation: b-up .5s var(--ease) both; }
/* the two things you do to the whole page, under the heading where they're seen */
.acts { display: flex; flex-wrap: wrap; gap: 6px 20px; }
.acts button { padding: 0; border: 0; background: none; font: 500 15px var(--ui); color: var(--ink-2); cursor: pointer; text-decoration: underline; text-underline-offset: 4px; text-decoration-color: rgba(13,14,16,.22); transition: color .2s, text-decoration-color .2s; }
.acts button:hover { color: var(--ink); text-decoration-color: currentColor; }
@keyframes b-up { from { opacity: 0; transform: translateY(6px); } }
.col { min-width: 0; display: flex; flex-direction: column; align-items: center; }
.zoom { width: ${W}px; }

.doc { position: relative; width: ${W}px; min-height: ${H}px; padding: 64px 72px; background: #fff; box-shadow: var(--sheet-sh); font: 400 13.5px/1.5 var(--doc); color: #1b1c1f; overflow-wrap: anywhere; --gap: 18px; }
.doc[data-d="1"] { font-size: 12.8px; line-height: 1.42; padding: 52px 64px; --gap: 13px; }
.doc[data-d="2"] { font-size: 12px; line-height: 1.36; padding: 44px 56px; --gap: 9px; }
.doc [contenteditable] { outline: none; border-radius: 2px; transition: background .2s; min-width: 1ch; }
.doc [contenteditable]:focus { background: rgba(47,123,255,.06); box-shadow: 0 0 0 3px rgba(47,123,255,.06); }
.doc [data-ph]:empty::before { content: attr(data-ph); color: #B9BBC1; pointer-events: none; }
.doc .nm { display: block; font-size: 2.15em; font-weight: 700; line-height: 1.1; letter-spacing: -.01em; }
.doc .ct { margin-top: 6px; color: #4d4f55; }
.doc .ct [data-k] { display: inline-block; max-width: 100%; }
.doc .sep { color: #b0b2b8; margin: 0 .45em; }
.doc .rule { height: 1.5px; margin: var(--gap) 0 0; background: #1b1c1f; }
.doc section { margin-top: var(--gap); }
.doc h2 { margin: 0 0 7px; padding-bottom: 3px; border-bottom: .8px solid #1b1c1f; font-size: .9em; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.doc .en { position: relative; margin-top: 8px; }
.doc .en:first-of-type { margin-top: 0; }
.doc .r1 { display: flex; justify-content: space-between; gap: 16px; font-weight: 700; }
.doc .r1 .dt { font-weight: 400; color: #4d4f55; white-space: nowrap; }
.doc .r2 { color: #4d4f55; }
.doc ul { margin: 3px 0 0; padding: 0 0 0 16px; list-style: disc; }
.doc li { margin: 1px 0; padding-left: 2px; }
.doc li::marker { color: #888; }
.doc .more { display: inline-block; margin-top: 6px; padding: 0; border: 0; background: none; font: 400 12.5px var(--ui); color: var(--ink-3); cursor: pointer; opacity: 0; transition: opacity .2s; }
.doc section:hover .more, .doc section:focus-within .more, .doc .more:focus-visible { opacity: 1; }
.doc .more:hover { color: var(--ink); }
.doc .add { margin-top: 26px; display: flex; flex-wrap: wrap; gap: 4px 18px; font: 400 13px var(--ui); color: var(--ink-3); }
.doc .add button { padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.doc .add button:hover { color: var(--ink); }
.doc.filling [contenteditable] { animation: b-fill .5s var(--ease) both; }
@keyframes b-fill { from { opacity: 0; filter: blur(3px); } }


.fn { position: absolute; left: 0; right: 10px; font: 400 18px/1.22 var(--hand); color: var(--pen); transition: top .35s var(--ease), opacity .4s; animation: b-in .45s var(--ease) both; }
.fn b { display: block; font-weight: 700; }
.fn span { display: block; font-size: 16px; color: var(--pen-ink); }
.fn.pencil { color: var(--pencil); }
.fn.pencil span { color: #6a6e76; }
.fn.x b, .fn.x span { text-decoration: line-through; text-decoration-thickness: 2px; }
.fn.x { opacity: .55; }
@keyframes b-in { from { opacity: 0; transform: translateX(-8px); } }
svg.thr { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
svg.thr path { fill: none; stroke: var(--pen); stroke-width: 1.4; stroke-linecap: round; opacity: .75; }
svg.thr path.pencil { stroke: var(--pencil); }

.drop { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; background: rgba(243,243,240,.82); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); font: 700 clamp(34px, 5vw, 64px)/1 var(--ui); letter-spacing: -.04em; opacity: 0; pointer-events: none; transition: opacity .2s; }
.drop.on { opacity: 1; }

.pill .note b { color: var(--pen); font: 700 17px/1.2 var(--hand); }
.pill .note small { display: block !important; color: var(--pen-ink); font: 400 15px/1.2 var(--hand); }
.pill .err b { color: var(--pen); }
.pill .bar2 i { animation: b-read 2.6s var(--ease) both; }
@keyframes b-read { from { transform: scaleX(0); } to { transform: scaleX(.92); } }

@media (max-width: 999px) {
  .bd { grid-template-columns: minmax(0, 1fr); gap: 18px; padding: 88px 20px 160px; }
  .marg { min-height: 0; }
  .marg .head { padding-top: 4px; }
  .marg h1 { margin-bottom: 12px; font-size: 28px; }
  .marg .fn, svg.thr { display: none; }
  .doc .flag { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.3px; text-underline-offset: 3px; text-decoration-skip-ink: none; }
  .doc .flag.pencil { text-decoration-style: dotted; text-decoration-color: var(--pencil); text-decoration-thickness: 1.5px; }
}
@media (max-width: 600px) {
  .bd { padding: 80px 12px 150px; }
  .marg .head { padding: 0 6px; }
  .marg h1 { font-size: 26px; }
  .zoom { width: 100% !important; zoom: 1 !important; }
  .doc, .doc[data-d] { width: 100%; min-height: 0; padding: 30px 20px 34px; font-size: 15px; line-height: 1.5; --gap: 18px; }
  .doc .nm { font-size: 1.75em; }
  .doc .r1 { flex-direction: column; gap: 0; }
  .doc .more { opacity: 1; }
}
`;

/* ---------------- one place to write ---------------- */

/** A line on the page: uncontrolled while you type in it, so the caret never jumps. */
function Ed({ k, v, ph, as = "span", cls = "", flag }: { k: string; v: string; ph: string; as?: "span" | "div" | "li"; cls?: string; flag?: Note["kind"] }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== v) el.textContent = v;
  }, [v]);
  return createElement(as, {
    ref,
    className: `${cls} ${flag ? `flag ${flag}` : ""}`.trim() || undefined,
    contentEditable: "plaintext-only",
    suppressContentEditableWarning: true,
    spellCheck: true,
    role: "textbox",
    "aria-label": ph,
    "data-k": k,
    "data-ph": ph,
  });
}

/* ---------------- the page's state ---------------- */

const clone = (s: Sheet): Sheet => structuredClone(s);
function listOf(s: Sheet, sec: string): Entry[] | undefined {
  if (sec === "exp") return s.exp;
  const x = s.extra.find((y) => y.id === sec);
  return x && x.kind === "list" ? x.items : undefined;
}
function setVal(s: Sheet, k: string, v: string) {
  const p = k.split(".");
  if (p.length === 1) {
    (s as unknown as Record<string, string>)[k] = v;
    return;
  }
  if (p[0] === "edu") {
    (s.edu[+p[1]] as unknown as Record<string, string>)[p[2]] = v;
    return;
  }
  const x = s.extra.find((y) => y.id === p[0]);
  if (x && x.kind === "line") {
    x.line = v;
    return;
  }
  const e = listOf(s, p[0])?.[+p[1]];
  if (!e) return;
  if (p[2] === "b") e.bullets[+p[3]] = v;
  else (e as unknown as Record<string, string>)[p[2]] = v;
}
/** Every line with something in it: an imported resume counts as finished. */
function filledKeys(s: Sheet): string[] {
  const out = ["name", "email", "phone", "city", "link", "skills"].filter((k) => (s as unknown as Record<string, string>)[k]?.trim());
  s.edu.forEach((e, i) => (["school", "degree", "date"] as const).forEach((f) => e[f].trim() && out.push(`edu.${i}.${f}`)));
  const roles = (sec: string, arr: Entry[]) =>
    arr.forEach((e, i) => {
      (["title", "org", "place", "dates"] as const).forEach((f) => e[f].trim() && out.push(`${sec}.${i}.${f}`));
      e.bullets.forEach((b, j) => b.trim() && out.push(`${sec}.${i}.b.${j}`));
    });
  roles("exp", s.exp);
  s.extra.forEach((x) => (x.kind === "list" ? roles(x.id, x.items) : x.line.trim() && out.push(`${x.id}.line`)));
  return out;
}
const hasLine = (s: Sheet) => s.exp.some((e) => e.bullets.some((b) => b.trim()));

function load(): { s: Sheet; t: string[] } {
  try {
    const s = asSheet(JSON.parse(localStorage.getItem(KEY) || "null"));
    if (s) return { s, t: JSON.parse(localStorage.getItem(`${KEY}-t`) || "[]") };
    // a draft from the builder before this one
    const old = JSON.parse(localStorage.getItem(OLD) || "null") as GeneratedCV | null;
    if (old && old.contact) {
      const s2 = fromCV(old);
      return { s: s2, t: filledKeys(s2) };
    }
  } catch {
    /* a draft that doesn't parse is no draft */
  }
  return { s: blankSheet(), t: [] };
}

export function Builder() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [s, setS] = useState<Sheet | null>(null);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [focusKey, setFocusKey] = useState("");
  const [focusNext, setFocusNext] = useState<string | null>(null);
  const [phase, setPhase] = useState<"write" | "reading" | "downloaded" | "making" | "keeping">("write");
  const [file, setFile] = useState("");
  const [err, setErr] = useState<{ b: string; s: string } | null>(null);
  const [wide, setWide] = useState(true);
  const [over, setOver] = useState(false);
  const [filling, setFilling] = useState(false);
  const [tick, setTick] = useState(0);
  const docRef = useRef<HTMLElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const margRef = useRef<HTMLElement>(null);
  const bdRef = useRef<HTMLElement>(null);
  const thrRef = useRef<SVGSVGElement>(null);
  const input = useRef<HTMLInputElement>(null);

  /* open on your draft, or an empty page with the cursor in the name */
  useEffect(() => {
    const { s: s0, t } = load();
    setS(s0);
    setTouched(new Set(t));
    if (!s0.name.trim()) setFocusNext("name");
    const size = () => {
      setWide(window.innerWidth >= 1000);
      setTick((n) => n + 1);
    };
    size();
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  useEffect(() => {
    if (!s) return;
    localStorage.setItem(KEY, JSON.stringify(s));
    localStorage.setItem(`${KEY}-t`, JSON.stringify([...touched]));
  }, [s, touched]);

  const edit = useCallback((f: (s: Sheet) => void) => {
    setS((p) => {
      if (!p) return p;
      const n = clone(p);
      f(n);
      return n;
    });
    setErr(null);
    setPhase((ph) => (ph === "downloaded" ? "write" : ph));
  }, []);
  const touch = useCallback((k: string, on = true) => {
    setTouched((t) => {
      if (t.has(k) === on) return t;
      const n = new Set(t);
      if (on) n.add(k);
      else n.delete(k);
      return n;
    });
  }, []);

  // the line to write in next, once it's on the page: focused once, after the render that made it
  useEffect(() => {
    if (!focusNext) return;
    setFocusNext(null);
    const el = docRef.current?.querySelector<HTMLElement>(`[data-k="${CSS.escape(focusNext)}"]`);
    if (!el || document.activeElement === el) return;
    el.focus({ preventScroll: focusNext === "name" });
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }, [focusNext]);

  /* ---------------- the red pen ---------------- */
  const all = useMemo(() => (s ? rules(s) : []), [s]);
  const [shown, setShown] = useState<Note[]>([]);
  const [crossed, setCrossed] = useState<Note[]>([]);
  const shownRef = useRef<Note[]>([]);
  useEffect(() => {
    if (!s) return;
    // a note waits until its line is finished; a new one never appears in the line you're typing in
    const ready = touched.has("name") && hasLine(s);
    const before = new Set(shownRef.current.map(noteId));
    const live = all.filter((x) => (touched.has(x.k) || (["email", "phone", "skills"].includes(x.k) && ready)) && !(x.k === focusKey && !before.has(noteId(x))));
    const ids = new Set(live.map(noteId));
    const still = new Set(all.map(noteId));
    const fixed = shownRef.current.filter((x) => !ids.has(noteId(x)) && !still.has(noteId(x)));
    const same = live.length === shownRef.current.length && live.every((x, i) => noteId(x) === noteId(shownRef.current[i]));
    if (same) return;
    shownRef.current = live;
    setShown(live);
    if (!fixed.length) return;
    setCrossed((c) => [...c.filter((x) => !fixed.some((f) => noteId(f) === noteId(x))), ...fixed]);
  }, [all, touched, focusKey, s]);
  // a fixed note stays crossed out a moment, then goes
  useEffect(() => {
    if (!crossed.length) return;
    const id = setTimeout(() => setCrossed([]), 1700);
    return () => clearTimeout(id);
  }, [crossed]);
  const flagAt = useMemo(() => {
    const m = new Map<string, Note["kind"]>();
    shown.forEach((n) => m.set(n.k, m.get(n.k) === "pen" ? "pen" : n.kind));
    return m;
  }, [shown]);

  /* ---------------- one page, always: it tightens itself before it would spill ---------------- */
  useLayoutEffect(() => {
    const d = docRef.current;
    const z = zoomRef.current;
    if (!d || !z) return;
    if (window.innerWidth <= 600) {
      d.dataset.d = "0";
      z.style.zoom = "1";
      return;
    }
    z.style.zoom = Math.min(1, (z.parentElement?.clientWidth || W) / W).toFixed(3);
    for (let n = 0; n <= 2; n++) {
      d.dataset.d = String(n);
      if (d.scrollHeight <= H) break;
    }
  }, [s, tick]);

  /* the margin: each note level with its line, never on top of another, a pen line to it */
  useLayoutEffect(() => {
    const svg = thrRef.current;
    const mg = margRef.current;
    const bd = bdRef.current;
    const d = docRef.current;
    if (!svg || !mg || !bd || !d) return;
    svg.innerHTML = "";
    if (!wide) return;
    const base = bd.getBoundingClientRect();
    const mr = mg.getBoundingClientRect();
    const zoom = +(zoomRef.current?.style.zoom || 1) || 1;
    const textLeft = d.getBoundingClientRect().left - base.left + parseFloat(getComputedStyle(d).paddingLeft) * zoom - 10;
    const head = mg.querySelector<HTMLElement>(".head");
    let floor = head ? head.offsetTop + head.offsetHeight + 28 : 0;
    let out = "";
    [...mg.querySelectorAll<HTMLElement>(".fn")]
      .map((el) => ({ el, t: d.querySelector<HTMLElement>(`[data-k="${CSS.escape(el.dataset.to!)}"]`) }))
      .filter((o): o is { el: HTMLElement; t: HTMLElement } => !!o.t)
      .map((o) => ({ ...o, r: o.t.getBoundingClientRect() }))
      .sort((a, b) => a.r.top - b.r.top)
      .forEach(({ el, r }) => {
        const top = Math.max(r.top - mr.top - 4, floor);
        el.style.top = `${top}px`;
        floor = top + el.offsetHeight + 14;
        if (el.classList.contains("x")) return;
        const y1 = mr.top - base.top + top + 12;
        const x1 = mr.right - base.left - 4;
        const y2 = r.top - base.top + Math.min(r.height, 18) / 2 + 1;
        const k = el.dataset.to!;
        out += `<path class="${el.classList.contains("pencil") ? "pencil" : ""}" d="${rough.line(x1, y1, textLeft, y2, (k.length * 7) % 97, 0.04)}"/>`;
      });
    svg.innerHTML = out;
  }, [shown, crossed, s, wide, tick]);

  /* ---------------- writing ---------------- */
  const onInput = (e: FormEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    const k = el.dataset.k;
    if (!k) return;
    const v = (el.textContent || "").replace(/\n/g, " ");
    edit((n) => setVal(n, k, v));
  };
  const onFocus = (e: FocusEvent<HTMLElement>) => setFocusKey((e.target as HTMLElement).dataset.k || "");
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    const k = el.dataset.k;
    if (!k) return;
    setFocusKey((f) => (f === k ? "" : f));
    if ((el.textContent || "").trim()) touch(k);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    const k = el.dataset.k;
    if (!k || !s) return;
    const p = k.split(".");
    if (e.key === "Enter") {
      e.preventDefault();
      if (el.tagName === "LI") {
        // Enter: a new line under this one. Enter on an empty last line: the next role.
        const arr = listOf(s, p[0])!;
        const i = +p[1];
        const j = +p[3];
        if (!(el.textContent || "").trim() && j === arr[i].bullets.length - 1 && j > 0) {
          edit((n) => {
            const a = listOf(n, p[0])!;
            a[i].bullets.splice(j, 1);
            a.splice(i + 1, 0, blankEntry());
          });
          setFocusNext(`${p[0]}.${i + 1}.title`);
          return;
        }
        touch(k);
        edit((n) => listOf(n, p[0])![i].bullets.splice(j + 1, 0, ""));
        setFocusNext(`${p[0]}.${i}.b.${j + 1}`);
        return;
      }
      // anywhere else, Enter moves on
      const all = [...(docRef.current?.querySelectorAll<HTMLElement>("[data-k]") || [])];
      const next = all[all.indexOf(el) + 1];
      if (next) setFocusNext(next.dataset.k!);
      else el.blur();
    } else if (e.key === "Backspace" && el.tagName === "LI" && !el.textContent) {
      const i = +p[1];
      const j = +p[3];
      if (listOf(s, p[0])![i].bullets.length < 2) return;
      e.preventDefault();
      touch(k, false);
      edit((n) => listOf(n, p[0])![i].bullets.splice(j, 1));
      setFocusNext(`${p[0]}.${i}.b.${Math.max(0, j - 1)}`);
    } else if (e.key === "Escape") el.blur();
  };
  const onPaste = (e: ClipboardEvent<HTMLElement>) => {
    if (!(e.target as HTMLElement).dataset.k) return;
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData.getData("text/plain") || "").replace(/\s*\n\s*/g, " "));
  };
  const more = (sec: string) => {
    if (!s) return;
    if (sec === "edu") {
      edit((n) => n.edu.push({ school: "", degree: "", date: "" }));
      setFocusNext(`edu.${s.edu.length}.degree`);
      return;
    }
    const len = listOf(s, sec)!.length;
    edit((n) => listOf(n, sec)!.push(blankEntry()));
    setFocusNext(`${sec}.${len}.title`);
  };
  const addSection = (x: (typeof EXTRAS)[number]) => {
    edit((n) => n.extra.push(x.kind === "list" ? { id: x.id as "projects", label: x.label, kind: "list", items: [blankEntry()] } : { id: x.id as "languages", label: x.label, kind: "line", line: "" }));
    setFocusNext(x.kind === "list" ? `${x.id}.0.title` : `${x.id}.line`);
  };
  const startOver = () => {
    setS(blankSheet());
    setTouched(new Set());
    setCrossed([]);
    setPhase("write");
    setFocusNext("name");
    track("builder_start_over");
  };

  /* ---------------- bring your old one ---------------- */
  const bring = async (f: File | null | undefined) => {
    if (!f) return;
    setFile(f.name);
    setPhase("reading");
    setErr(null);
    (document.activeElement as HTMLElement | null)?.blur?.();
    try {
      const body = new FormData();
      body.append("file", f);
      const res = await fetch("/api/ats/parse", { method: "POST", body });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.text) throw new Error(j.code === "NOT_A_CV" ? "That doesn’t look like a resume." : j.error || "We couldn’t read that file.");
      const got = readResume(j.text);
      if (!got.name && !got.exp.some((e) => e.title)) throw new Error("We couldn’t find a resume in that file.");
      setS(got);
      setTouched(new Set(filledKeys(got)));
      setCrossed([]);
      setFilling(true);
      setTimeout(() => setFilling(false), 700);
      track("builder_imported");
    } catch (e) {
      setErr({ b: e instanceof Error ? e.message : "We couldn’t read that file.", s: "A PDF or Word file with selectable text reads best." });
    }
    setPhase("write");
  };
  useEffect(() => {
    let depth = 0;
    const files = (e: DragEvent) => !!e.dataTransfer?.types?.includes("Files");
    const enter = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth++;
      setOver(true);
    };
    const leave = (e: DragEvent) => {
      if (!files(e)) return;
      if (--depth <= 0) {
        depth = 0;
        setOver(false);
      }
    };
    const overF = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      bring(e.dataTransfer?.files?.[0]);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", overF);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", overF);
      window.removeEventListener("drop", drop);
    };
  }, []);

  /* ---------------- the PDF, free; the paid step is a job ---------------- */
  const download = async () => {
    if (!s) return;
    setPhase("making");
    try {
      await downloadResume(toCV(s));
      track("resume_downloaded", { from: "builder", signed_in: !!user });
      setPhase("downloaded");
    } catch {
      setErr({ b: "The PDF didn’t come out.", s: "Try again in a moment." });
      setPhase("write");
    }
  };
  const keep = useCallback(
    async (sheet: Sheet) => {
      setPhase("keeping");
      const res = await fetch("/api/cv-builder/save", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cv: toCV(sheet) }) });
      if (!res.ok) {
        setErr({ b: "It didn’t save to your desk.", s: "Try again in a moment." });
        setPhase("write");
        return;
      }
      track("resume_built", { kind: "new", from: "builder" });
      router.push(ROUTES.APP.JOBS);
    },
    [router]
  );
  const fitToJob = () => {
    if (!s) return;
    track("builder_fit_job", { signed_in: !!user });
    if (user) return keep(s);
    localStorage.setItem(KEY, JSON.stringify(s));
    window.location.href = `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(`${ROUTES.PUBLIC.CV_BUILDER}?fit=1`)}`;
  };
  // back from signing up: the resume goes onto your desk, and on to the job
  const back = useRef(false);
  useEffect(() => {
    if (loading || !user || !s || back.current) return;
    if (new URLSearchParams(window.location.search).get("fit") !== "1") return;
    back.current = true;
    window.history.replaceState({}, "", ROUTES.PUBLIC.CV_BUILDER);
    keep(s);
  }, [loading, user, s, keep]);

  if (!s) return <Root current="" bar="bare" aux={null}>{null}</Root>;

  /* ---------------- the page ---------------- */
  const named = !!s.name.trim();
  const fl = (k: string) => (wide ? undefined : flagAt.get(k));
  const ex = <T extends Record<string, unknown>>(arr: T[], i: number, f: keyof T & keyof typeof HINT) => String(arr[i]?.[f] ?? HINT[f]);
  const roles = (sec: string, label: string, arr: Entry[], exArr: typeof EX.exp) => (
    <section key={sec} data-s={sec}>
      <h2>{label}</h2>
      {arr.map((e, i) => (
        <div className="en" key={i}>
          <div className="r1">
            <Ed k={`${sec}.${i}.title`} v={e.title} ph={ex(exArr, i, "title")} flag={fl(`${sec}.${i}.title`)} />
            <Ed k={`${sec}.${i}.dates`} v={e.dates} ph={sec === "projects" ? "When (optional)" : ex(exArr, i, "dates")} cls="dt" flag={fl(`${sec}.${i}.dates`)} />
          </div>
          <div className="r2">
            <Ed k={`${sec}.${i}.org`} v={e.org} ph={sec === "projects" ? "Your role, or the tools" : ex(exArr, i, "org")} />
            {sec !== "projects" && (
              <>
                <span className="sep" aria-hidden="true">·</span>
                <Ed k={`${sec}.${i}.place`} v={e.place} ph={ex(exArr, i, "place")} />
              </>
            )}
          </div>
          <ul>
            {e.bullets.map((b, j) => (
              <Ed key={j} as="li" k={`${sec}.${i}.b.${j}`} v={b} ph={exArr[i]?.bullets[j] || HINT.bullet} flag={fl(`${sec}.${i}.b.${j}`)} />
            ))}
          </ul>
        </div>
      ))}
      <button className="more" type="button" onClick={() => more(sec)}>
        + another
      </button>
    </section>
  );
  const extra = (id: string) => s.extra.find((x) => x.id === id);
  const line = (id: "languages" | "certs") => {
    const x = extra(id);
    if (!x || x.kind !== "line") return null;
    const ph = EXTRAS.find((y) => y.id === id)!.ph!;
    return (
      <section key={id} data-s={id}>
        <h2>{x.label}</h2>
        <Ed as="div" k={`${id}.line`} v={x.line} ph={ph} />
      </section>
    );
  };
  const list = (id: "projects" | "leadership") => {
    const x = extra(id);
    return x && x.kind === "list" ? roles(id, x.label, x.items, []) : null;
  };
  const can = EXTRAS.filter((c) => !extra(c.id));

  // the same order as the PDF: education first, for people starting out
  const page = (
    <article
      ref={docRef}
      className={`doc ${filling ? "filling" : ""}`}
      aria-label="Your resume"
      onInput={onInput}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKey}
      onPaste={onPaste}
    >
      <Ed as="div" k="name" v={s.name} ph={EX.name} cls="nm" flag={fl("name")} />
      <div className="ct">
        {(["email", "phone", "city", "link"] as const).map((k, i) => (
          <span key={k}>
            {i > 0 && (
              <span className="sep" aria-hidden="true">
                ·
              </span>
            )}
            <Ed k={k} v={s[k]} ph={k === "link" ? `${EX.link} (optional)` : EX[k]} flag={fl(k)} />
          </span>
        ))}
      </div>
      <div className="rule" />
      <section data-s="edu">
        <h2>Education</h2>
        {s.edu.map((e, i) => (
          <div className="en" key={i}>
            <div className="r1">
              <Ed k={`edu.${i}.degree`} v={e.degree} ph={ex(EX.edu, i, "degree")} />
              <Ed k={`edu.${i}.date`} v={e.date} ph={ex(EX.edu, i, "date")} cls="dt" flag={fl(`edu.${i}.date`)} />
            </div>
            <div className="r2">
              <Ed k={`edu.${i}.school`} v={e.school} ph={ex(EX.edu, i, "school")} />
            </div>
          </div>
        ))}
        <button className="more" type="button" onClick={() => more("edu")}>
          + another school
        </button>
      </section>
      {list("projects")}
      {roles("exp", "Experience", s.exp, EX.exp)}
      {list("leadership")}
      {line("certs")}
      <section data-s="skills">
        <h2>Skills</h2>
        <Ed as="div" k="skills" v={s.skills} ph={EX.skills} flag={fl("skills")} />
      </section>
      {line("languages")}
      {can.length > 0 && (
        <div className="add">
          {can.map((c) => (
            <button key={c.id} type="button" onClick={() => addSection(c)}>
              + {c.label}
            </button>
          ))}
        </div>
      )}
    </article>
  );

  /* ---------------- the pill ---------------- */
  const pens = shown.filter((x) => x.kind === "pen").length;
  const here = !wide ? shown.find((x) => x.k === focusKey) : undefined;
  const pill =
    phase === "reading" ? (
      <>
        <span className="bar2" aria-hidden="true">
          <i />
        </span>
        <PillText k="reading" b={`Reading ${file || "your resume"}…`} s="The way an ATS does." />
      </>
    ) : phase === "keeping" ? (
      <>
        <span className="bar2" aria-hidden="true">
          <i />
        </span>
        <PillText k="keeping" b="Putting it on your desk…" s="Next, paste the job." />
      </>
    ) : err ? (
      <>
        <span className="tx swap err" key="err">
          <b>{err.b}</b>
          <small>{err.s}</small>
        </span>
        <button className="btn two" type="button" onClick={() => setErr(null)}>
          OK
        </button>
      </>
    ) : here ? (
      <span className="tx swap note" key={noteId(here)}>
        <b>{here.b}</b>
        <small>{here.s}</small>
      </span>
    ) : phase === "downloaded" ? (
      <>
        <PillText k="dl" b="Downloaded. No account, no watermark." s={`Got a job in mind? We’ll fit this resume to it, $${PRICING.SINGLE.price} a job.`} />
        <button className="btn" type="button" onClick={fitToJob}>
          Fit it to a job
        </button>
      </>
    ) : !named ? (
      <PillText k="empty" b="It saves as you type." s="In this browser. No account." />
    ) : (
      <>
        <PillText
          k={`w${pens}`}
          b={pens ? (pens === 1 ? "One red note." : `${pens} red notes.`) : hasLine(s) ? "Nothing an ATS would trip on." : "It saves as you type."}
          s={pens ? "Fix them, or download it as it is." : "The PDF is free. No account."}
        />
        <button className="btn" type="button" onClick={download} disabled={phase === "making"}>
          {phase === "making" ? "Making it…" : "Download PDF"}
        </button>
      </>
    );

  const notes = [...shown.map((n) => ({ n, x: false })), ...crossed.map((n) => ({ n, x: true }))];
  return (
    <Root
      current=""
      bar="bare"
      aux={
        user ? (
          <Link className="aux" href={ROUTES.APP.DASHBOARD}>
            Your desk
          </Link>
        ) : (
          <Link className="aux" href={`${ROUTES.AUTH.LOGIN}?redirect=${encodeURIComponent(ROUTES.PUBLIC.CV_BUILDER)}`}>
            Log in
          </Link>
        )
      }
      pill={pill}
    >
      <main className="bd" ref={bdRef}>
        <aside className="marg" ref={margRef} aria-label="Your page, and what an ATS would trip on">
          <div className="head">
            {!named && <h1>Write over the grey.</h1>}
            <div className="acts">
              <button type="button" onClick={() => input.current?.click()}>
                Bring your old resume
              </button>
              {named && (
                <button type="button" onClick={startOver}>
                  Start over
                </button>
              )}
            </div>
          </div>
          {wide &&
            notes.map(({ n, x }) => (
              <div key={`${x ? "x" : ""}${noteId(n)}`} className={`fn ${n.kind} ${x ? "x" : ""}`} data-to={n.k} role={x ? undefined : "note"}>
                <b>{n.b}</b>
                <span>{n.s}</span>
              </div>
            ))}
        </aside>
        <div className="col">
          <div className="zoom" ref={zoomRef}>
            {page}
          </div>
        </div>
        <svg className="thr" ref={thrRef} aria-hidden="true" />
      </main>
      <div className={`drop ${over ? "on" : ""}`} aria-hidden="true">
        Drop it anywhere.
      </div>
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx,.doc"
        hidden
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          bring(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </Root>
  );
}
