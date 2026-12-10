import {
  calculateDeterministicScore,
  type CheckResult,
  type DeterministicATSResult,
} from "@/lib/ats/deterministicScoring";
import type { GeneratedCV } from "@/types/cv";

/*
 * Turns a resume's text and the deterministic checks into "red pen" notes that sit
 * next to the line they are about, the way a teacher marks an essay. The score and
 * the points are the scorer's own; nothing here is estimated.
 */

export type LineKind = "name" | "heading" | "bullet" | "text";

export interface PaperLine {
  text: string;
  kind: LineKind;
}

export interface PaperNote {
  id: string;
  /** Points this check is worth. */
  points: number;
  /** Short margin note. */
  text: string;
  /** Index of the line the note points at. */
  line: number;
}

export interface Annotated {
  score: number;
  lines: PaperLine[];
  notes: PaperNote[];
  result: DeterministicATSResult;
}

const BULLET = /^[-*•·●○◦‣⁃▪▫►▸➢✓✔]\s*/u;
const SECTION =
  /^(professional\s+)?(summary|profile|objective|about( me)?|experience|work experience|employment|education|skills|technical skills|computer skills|projects|certifications?|languages|leadership|activities|volunteer(ing)?|awards|honors|interests|contact( me)?|references)\s*:?$/i;

function kindOf(line: string, index: number): LineKind {
  if (index === 0) return "name";
  if (BULLET.test(line)) return "bullet";
  const letters = line.replace(/[^A-Za-zÀ-ž]/g, "");
  const shortLine = line.length <= 40 && line.split(/\s+/).length <= 4 && !/[.,;]$/.test(line);
  if (shortLine && (SECTION.test(line) || (letters.length >= 3 && letters === letters.toUpperCase()))) return "heading";
  return "text";
}

/** The lines exactly as the scorer reads them (trimmed, blank lines dropped). */
export function paperLines(cvText: string): PaperLine[] {
  return cvText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map((text, i) => ({ text, kind: kindOf(text, i) }));
}

function allChecks(result: DeterministicATSResult): CheckResult[] {
  const c = result.categories;
  return [...c.format.checks, ...c.structure.checks, ...c.keywords.checks, ...c.readability.checks];
}

const EMAIL = /[\w.-]+@[\w.-]+\.\w+/;
const PHONE = /(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/;
const DIGIT = /\d/;

function find(lines: PaperLine[], test: (l: PaperLine, i: number) => boolean, fallback = 0): number {
  const i = lines.findIndex(test);
  return i === -1 ? fallback : i;
}

function headingLine(lines: PaperLine[], word: RegExp, fallback = 0) {
  return find(lines, (l) => l.kind === "heading" && word.test(l.text), fallback);
}

function contactLine(lines: PaperLine[]) {
  return find(lines.slice(0, 12), (l) => EMAIL.test(l.text) || PHONE.test(l.text), 0);
}

/** Where on the page a failed check should be written, and what the note says. */
function place(check: CheckResult, lines: PaperLine[], result: DeterministicATSResult): Omit<PaperNote, "id" | "points"> {
  const skills = result.metadata.keywordStats.hardSkillsCount;
  const words = result.metadata.wordCount;
  switch (check.id) {
    case "single_column":
      return {
        text: "Two columns. It reads straight across.",
        line: find(lines, (l) => /\S(\t{2,}| {4,})\S/.test(l.text) || l.text.includes("|"), 0),
      };
    case "no_pipes":
      return { text: "Table lines. It reads them as columns.", line: find(lines, (l, i) => i >= 6 && l.text.includes("|"), 0) };
    case "contact_in_body":
      return { text: "No email or phone it can find.", line: 0 };
    case "standard_bullets": {
      const odd = lines.findIndex((l) => /^[·●○◦‣⁃▪▫►▸➢✓✔]/u.test(l.text));
      if (odd !== -1) return { text: "Odd bullet characters.", line: odd };
      const exp = headingLine(lines, /experience|employment|work/i, 0);
      return { text: "Lines, not bullets.", line: Math.min(exp + 1, lines.length - 1) };
    }
    case "no_special_chars":
      return { text: "Symbols it can't read.", line: find(lines, (l) => /[·●○◦‣⁃▪▫]|[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{27BF}]/u.test(l.text), 0) };
    case "no_creative_dividers":
      return { text: "Decorative dividers.", line: find(lines, (l) => /[═━─▬★●◆■▪►▸⚡🔥✨]/u.test(l.text), 0) };
    case "has_experience":
      return { text: "No Experience heading it knows.", line: 0 };
    case "has_education":
      return { text: "No Education heading it knows.", line: 0 };
    case "has_skills":
      return { text: "No Skills heading it knows.", line: 0 };
    case "has_email":
      return { text: "No email.", line: contactLine(lines) };
    case "has_phone":
      return { text: "No phone number.", line: contactLine(lines) };
    case "has_linkedin":
      return { text: "No LinkedIn.", line: contactLine(lines) };
    case "has_summary":
      return { text: "No summary up top.", line: 0 };
    case "quantified_achievements": {
      const exp = headingLine(lines, /experience|employment|work/i, -1);
      const line = find(lines, (l, i) => i > exp && (l.kind === "bullet" || l.kind === "text") && !DIGIT.test(l.text) && l.text.length > 20, exp === -1 ? 0 : exp);
      return { text: "No numbers anywhere.", line };
    }
    case "consistent_dates":
      return { text: "Dates written different ways.", line: find(lines, (l) => /\b(19|20)\d{2}\b/.test(l.text), 0) };
    case "has_skills_listed":
      return { text: `Only ${skills} skill${skills === 1 ? "" : "s"} it can pick out.`, line: headingLine(lines, /skill/i, 0) };
    case "word_count":
      return { text: words < 150 ? `${words} words in all. It wants 150+.` : `${words.toLocaleString("en-US")} words. Too long.`, line: lines.length - 1 };
    case "white_space":
      return { text: "Sections run together.", line: 0 };
    case "bullet_structure": {
      const long = lines.findIndex((l) => l.kind === "bullet" && l.text.length > 130);
      if (long !== -1) return { text: "Bullets too long.", line: long };
      const exp = headingLine(lines, /experience|employment|work/i, 0);
      return { text: "Lines, not bullets.", line: Math.min(exp + 1, lines.length - 1) };
    }
    default:
      return { text: check.message, line: 0 };
  }
}

export function annotate(cvText: string): Annotated {
  const result = calculateDeterministicScore(cvText);
  const lines = paperLines(cvText);
  const placed = allChecks(result)
    .filter((c) => !c.passed)
    .map((c) => ({ id: c.id, points: c.points, ...place(c, lines, result) }));
  // Two checks that say the same thing on the same line read as one note.
  const notes: PaperNote[] = [];
  for (const n of placed) {
    const twin = notes.find((m) => m.line === n.line && m.text === n.text);
    if (twin) twin.points += n.points;
    else notes.push({ ...n });
  }
  notes.sort((a, b) => a.line - b.line || b.points - a.points);
  return { score: result.overallScore, lines, notes, result };
}

/* ------------------------------------------------------------------ */
/* After the fix: the optimized CV as a page, and what is left to do. */
/* ------------------------------------------------------------------ */

export interface PencilNote {
  id: string;
  points: number;
  text: string;
  /** Which part of the rebuilt page it sits next to. */
  anchor: "top" | "contact" | "experience" | "projects" | "skills" | "end";
}

const TODO: Record<string, Omit<PencilNote, "id" | "points">> = {
  has_linkedin: { text: "Add your LinkedIn.", anchor: "contact" },
  has_phone: { text: "Add a phone number.", anchor: "contact" },
  has_email: { text: "Add an email.", anchor: "contact" },
  contact_in_body: { text: "Add an email or phone.", anchor: "contact" },
  has_summary: { text: "A one-line summary here.", anchor: "top" },
  quantified_achievements: { text: "A number, if you have one.", anchor: "experience" },
  word_count: { text: "A line more per project.", anchor: "projects" },
  has_skills_listed: { text: "More skills you really use.", anchor: "skills" },
  has_skills: { text: "A Skills section.", anchor: "skills" },
  has_experience: { text: "An Experience section.", anchor: "experience" },
  has_education: { text: "An Education section.", anchor: "end" },
  consistent_dates: { text: "One date format throughout.", anchor: "experience" },
};

export function pencilNotes(checks: CheckResult[]): PencilNote[] {
  return checks
    .filter((c) => !c.passed)
    .map((c) => ({ id: c.id, points: c.points, ...(TODO[c.id] ?? { text: c.suggestion, anchor: "end" as const }) }));
}

/** Failed checks of a deterministic result as returned by the API (categories carry `checks`). */
export function failedChecks(categories: Record<string, { checks?: CheckResult[] }> | undefined): CheckResult[] {
  if (!categories) return [];
  return Object.values(categories).flatMap((c) => c.checks ?? []).filter((c) => !c.passed);
}

/** Splits text into plain and highlighted parts, marking what the user typed in. */
export function markAnswers(text: string, answers: string[]): { text: string; mark: boolean }[] {
  const needles = answers
    .flatMap((a) => {
      const whole = a.trim();
      const numbers = whole.match(/\d[\d,.]*\s*[%+]?/g) ?? [];
      return [whole, ...numbers.map((n) => n.trim())];
    })
    .filter((n) => n.length > 0)
    .sort((a, b) => b.length - a.length);
  if (needles.length === 0) return [{ text, mark: false }];
  const escaped = needles.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  return text
    .split(re)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, mark: needles.some((n) => n.toLowerCase() === part.toLowerCase()) }));
}

export type { GeneratedCV };
