import type { GeneratedCV } from "@/types/cv";
import type { Asks } from "@/lib/match/asks";
import { cvBlocks, type CVBlock } from "@/lib/pdf/cvLayout";
import { paperLines } from "@/lib/ats/annotate";

export interface MissingSkill {
  skill: string;
  required?: boolean;
}

/** Company and role for the band: from the asks if we have them, else from the saved title. */
export function jobLabel(asks: Asks | null | undefined, title: string): { company: string; role: string } {
  if (asks && (asks.company || asks.role)) return { company: asks.company, role: asks.role };
  const t = (title || "").trim();
  const at = t.match(/^(.*?)\s+(?:at|@)\s+(.+)$/i);
  if (at) return { role: at[1].trim(), company: at[2].trim() };
  const dash = t.split(/\s+[–—-]\s+/);
  if (dash.length === 2) return { role: dash[0].trim(), company: dash[1].trim() };
  return { company: "", role: t === "Job posting" ? "" : t };
}

const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();

function cvText(cv: GeneratedCV): string {
  return cvBlocks(cv)
    .map((b) => ("text" in b ? b.text : b.kind === "row" ? `${b.left} ${b.right || ""}` : b.kind === "bullets" ? b.items.join(" ") : ""))
    .join(" ");
}

/** Required skills the scorer found missing that the tailored resume still doesn't name. */
export function stillMissing(missing: MissingSkill[] | null | undefined, cv: GeneratedCV, asks?: Asks | null): string[] {
  if (!Array.isArray(missing)) return [];
  const text = ` ${flat(cvText(cv))} `;
  // Where the posting itself calls a skill a plus, it isn't required, whatever the scorer says.
  const has = (a: { ask: string }, skill: string) => ` ${flat(a.ask)} `.includes(` ${flat(skill)} `);
  const optional = (skill: string) =>
    !!asks?.asks?.some((a) => !a.required && has(a, skill)) && !asks.asks.some((a) => a.required && has(a, skill));
  return missing
    .filter((m) => m?.skill && m.required !== false && !optional(m.skill) && !text.includes(` ${flat(m.skill)} `))
    .map((m) => m.skill);
}

export type Section = "summary" | "experience" | "projects" | "skills" | "other";

export interface Change {
  key: string;
  section: Section;
}

/**
 * Which lines of the tailored resume are new: a paragraph or bullet whose words don't
 * appear in the original resume. Rows, dates and headings are never marked.
 */
export function changedBlocks(blocks: CVBlock[], original: string): Change[] {
  const source = flat(original).replace(/\s+/g, "");
  const isNew = (t: string) => {
    const f = flat(t).replace(/\s+/g, "");
    return f.length > 8 && !source.includes(f);
  };
  const out: Change[] = [];
  let section: Section = "other";
  blocks.forEach((b, k) => {
    if (b.kind === "heading") {
      const s = b.section as string;
      section = s === "summary" ? "summary" : s === "experience" ? "experience" : s === "projects" ? "projects" : s === "skills" ? "skills" : "other";
    } else if (b.kind === "paragraph" && isNew(b.text)) {
      out.push({ key: String(k), section });
    } else if (b.kind === "bullets") {
      b.items.forEach((t, j) => isNew(t) && out.push({ key: `${k}.${j}`, section }));
    }
  });
  return out;
}

/** The key of the first heading of a section, to hang a note on. */
export function headingKey(blocks: CVBlock[], section: string): string | null {
  const k = blocks.findIndex((b) => b.kind === "heading" && b.section === section);
  return k === -1 ? null : String(k);
}

/* ---------- lines of a page, to tie an ask or a letter's phrase to one of them ---------- */

/** A line of a page as the page draws it: `key` is the block key CvDoc or PlainDoc uses. */
export interface DocLine {
  key: string;
  text: string;
  /** "head" for the name, contact and headings; "summary" for the candidate's self-description. */
  section: string;
}

const SUMMARY_HEAD = /^(summary|professional summary|profile|professional profile|objective|career objective|about me|about)\s*:?$/i;

/** The uploaded resume's lines, as PlainDoc keys them. */
export function plainLines(text: string): DocLine[] {
  let section = "other";
  return paperLines(text)
    .slice(0, 80)
    .map((l, i) => {
      if (l.kind === "heading") section = SUMMARY_HEAD.test(l.text) ? "summary" : l.text.toLowerCase();
      return { key: String(i), text: l.text, section: l.kind === "heading" || l.kind === "name" || (i < 3 && /@|\d{3}/.test(l.text)) ? "head" : section };
    });
}

/** A tailored resume's lines, as CvDoc keys them. */
export function cvLines(blocks: CVBlock[]): DocLine[] {
  const out: DocLine[] = [];
  let section = "other";
  blocks.forEach((b, k) => {
    if (b.kind === "heading") section = String(b.section);
    else if (b.kind === "paragraph" || b.kind === "sub" || b.kind === "details") out.push({ key: String(k), text: b.text, section });
    else if (b.kind === "row") out.push({ key: String(k), text: b.right ? `${b.left} ${b.right}` : b.left, section });
    else if (b.kind === "bullets") b.items.forEach((t, j) => out.push({ key: `${k}.${j}`, text: t, section }));
  });
  return out;
}

const NOISE = new Set("a an and the of in on at to for with by from as or my i me our your is was were be been this that it its".split(" "));
const keyWords = (s: string) => new Set(flat(s).split(" ").filter((w) => w.length > 1 && !NOISE.has(w)));

/**
 * The line a quote stands on: the same line, or failing that the one that shares most of its
 * words. Never the summary: it isn't proof. Null when no line shares enough.
 */
export function matchLine(lines: DocLine[], quote: string, min = 0.5): string | null {
  const q = flat(quote);
  if (!q) return null;
  const pool = lines.filter((l) => l.section !== "head" && l.section !== "summary");
  const same = pool.find((l) => {
    const f = flat(l.text);
    return f === q || (f.length > 12 && (f.includes(q) || q.includes(f)));
  });
  if (same) return same.key;
  const want = keyWords(quote);
  if (want.size < 2) return null;
  let best: string | null = null;
  let score = 0;
  for (const l of pool) {
    const have = keyWords(l.text);
    let hit = 0;
    want.forEach((w) => have.has(w) && hit++);
    const sc = hit / want.size;
    if (sc > score) {
      score = sc;
      best = l.key;
    }
  }
  return score >= min ? best : null;
}

const STOP = new Set("and the for with our your you who are that this from into own will can all any per its their them they have has team teams work working year years plus nice using use used able strong good great clear".split(" "));

/** The words an ask and a resume line share, as they are written in the line. */
export function sharedWords(ask: string, line: string): string[] {
  const want = new Set((ask.toLowerCase().match(/[a-z0-9+#/.]+/g) || []).map((w) => w.replace(/[.]+$/, "")).filter((w) => (w.length > 2 || /[+#]/.test(w)) && !STOP.has(w)));
  return (line.match(/[A-Za-z0-9+#/.]+/g) || []).map((w) => w.replace(/[.]+$/, "")).filter((w) => want.has(w.toLowerCase()));
}

