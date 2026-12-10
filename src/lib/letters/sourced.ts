import { openai, CV_MODEL } from "@/lib/ai/client";

/** The model that rewrites resumes without inventing facts writes and checks letters too. */
const LETTER_MODEL = CV_MODEL;
import type { GeneratedCV } from "@/types/cv";
import { cvBlocks } from "@/lib/pdf/cvLayout";

/*
 * A letter where every claim has a source.
 * The model writes the letter and, for each thing it says about the candidate, quotes the
 * resume line it came from. We keep a source only if that line is really on the resume and
 * the quoted phrase is really in the letter. The letter never upgrades what the resume says
 * ("helped build" stays "helped build"), and a required skill the resume lacks is named as a
 * gap, never claimed.
 */

export interface LetterSource {
  /** Words of the paragraph, exactly as written there. */
  phrase: string;
  /** The resume line they come from, exactly as written on the resume. */
  line: string;
  section: string;
}

export interface LetterParagraph {
  text: string;
  sources: LetterSource[];
  /** What the resume doesn't back, as the check found it: drawn in red pen. */
  unsupported?: { phrase: string; why: string }[];
}

export interface SourcedLetter {
  version: 2;
  paragraphs: LetterParagraph[];
  /** Required skills the resume lacks; the letter names them without claiming them. */
  gaps: string[];
}

export interface ResumeLine {
  text: string;
  section: string;
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
const words = (s: string) => norm(s).match(/[a-z0-9+#]+/g) ?? [];
const STOP = new Set("a an and the of in on at to for with by from as or my i me our your their is was were be been am are this that it its".split(" "));
const content = (s: string) => words(s).filter((w) => !STOP.has(w));

/**
 * The resume as lines with the section each sits in: from the tailored resume if there is one.
 * The summary is left out: it describes the candidate, it isn't evidence.
 */
export function resumeLines(cv: GeneratedCV | null, text: string): ResumeLine[] {
  if (cv) {
    const out: ResumeLine[] = [];
    let section = "other";
    for (const b of cvBlocks(cv)) {
      if (b.kind === "heading") section = String(b.section || "other");
      else if (b.kind === "paragraph" || b.kind === "sub" || b.kind === "details") out.push({ text: b.text, section });
      else if (b.kind === "row") out.push({ text: b.right ? `${b.left} · ${b.right}` : b.left, section });
      else if (b.kind === "bullets") b.items.forEach((t) => t.trim() && out.push({ text: t.trim(), section }));
    }
    const summary = norm(cv.summary || "");
    return out.filter((l) => l.text.length > 2 && l.section !== "summary" && (!summary || norm(l.text) !== summary));
  }
  const HEAD = /^(summary|profile|experience|work experience|employment|projects|education|skills|technical skills|certifications|activities|leadership|volunteer)/i;
  let section = "other";
  const out: ResumeLine[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const t = raw.replace(/^[\s•●▪◦‣*\-–—·]+/, "").trim();
    if (!t) continue;
    if (t.length < 40 && HEAD.test(t)) {
      section = t.toLowerCase().split(/\s/)[0];
      continue;
    }
    if (section !== "summary" && section !== "profile") out.push({ text: t, section });
  }
  return out;
}

const SECTION: Record<string, string> = { experience: "Experience", work: "Experience", employment: "Experience", projects: "Projects", education: "Education", skills: "Skills", technical: "Skills", summary: "Summary", profile: "Summary" };
export const sectionLabel = (s: string) => SECTION[s] || "Resume";

const LENGTH = { short: "3 short paragraphs, about 150 words in all", medium: "3 or 4 paragraphs, about 230 words in all", long: "4 or 5 paragraphs, about 320 words in all" } as const;
const TONE = {
  professional: "Plain, direct and confident. No flourishes.",
  friendly: "Warm and natural, as a person would write, but still professional.",
  formal: "Formal and courteous, in traditional business-letter register.",
} as const;

export type Tone = keyof typeof TONE;
export type Length = keyof typeof LENGTH;

function prompt(lines: ResumeLine[], posting: string, o: { name: string; company: string; role: string; tone: Tone; length: Length; gaps: string[] }) {
  const numbered = lines.map((l, i) => `${i + 1}. [${l.section}] ${l.text}`).join("\n");
  return `Write a cover letter for ${o.name || "the candidate"} applying to ${o.role || "this role"}${o.company ? ` at ${o.company}` : ""}.

THE RESUME, one line per number. It is the only source of facts about the candidate:
${numbered}

THE POSTING:
${posting.slice(0, 6000)}

RULES
- Every fact about the candidate (an employer, a task, a tool, a number, a degree, a project) must come from one resume line. Write nothing about the candidate that no line says.
- Never make a claim stronger than its line. If the line says "helped build", write "helped build", not "built" or "led". Keep numbers exactly as the line has them. A class or group project stays a class or group project.
- Don't invent motivations, anecdotes, achievements, soft skills or years of experience.
- Use each resume line at most once.
- No sentences that judge the fit or draw conclusions: not "which aligns with the requirements", "this has equipped me to", "this makes me a strong candidate", "essential for the role". Say what was done and let the reader judge.
- Build each body paragraph on one thing the posting needs that the resume truly answers. Mention the need in a natural clause, then what the candidate did. Never pair a need with a line that doesn't answer it; skip needs nothing answers.
- Write like a person, in natural sentences. Never copy a resume line's formatting: no bullets, "·" or "•", date ranges, or city names after an employer. Light rewording is fine; strengthening is not.
- Don't recite the posting ("The posting asks for...", "The role calls for..."). Don't open every paragraph the same way.
- Never comment on the resume itself or on what the candidate's work is not ("my resume doesn't describe...", "these examples aren't about...", "the work I can speak to directly"). The one gap sentence is the only place a missing skill is mentioned.
- Open with one sentence: who the candidate is, from the education or most recent role line, and the role they're applying for.
- ${o.gaps.length ? `The posting asks for ${o.gaps.join(", ")}, which the resume doesn't show. Don't claim ${o.gaps.length > 1 ? "them" : "it"}. Name only the first of them, once, in a short plain sentence such as "I haven't used ${o.gaps[0]} yet." No promises, no "eager to learn".` : "If the posting asks for something the resume doesn't show, don't claim it."}
- Speak to what this posting asks for, using the posting's own words where they honestly fit the resume line.
- No clichés: not "I am writing to express", "I am excited to apply", "passionate", "team player", "fast-paced", "hit the ground running", "perfect fit".
- Tone: ${TONE[o.tone]}
- Length: ${LENGTH[o.length]}, plus the greeting and the sign-off.
- English. Start with "Dear ${o.company ? `${o.company} hiring team` : "hiring team"},". End with "Sincerely," and the name on its own line.

SOURCES
For each paragraph, list every phrase that states a fact about the candidate, and the resume line it comes from:
- "phrase": the words exactly as they appear in your paragraph (3 to 12 words).
- "line": the number of the resume line it comes from.

Return JSON:
{
  "greeting": "Dear ...,",
  "paragraphs": [ { "text": "...", "sources": [ { "phrase": "...", "line": 3 } ] } ],
  "signoff": "Sincerely,\\n${o.name || "Name"}"
}`;
}

/** Keep a source only if its phrase is in the paragraph and really says what the line says. */
function verify(paragraph: string, raw: { phrase?: string; line?: number | string }, lines: ResumeLine[]): LetterSource | null {
  const line = lines[Number(raw.line) - 1];
  const phrase = (raw.phrase || "").trim();
  if (!line || phrase.length < 3) return null;
  const at = norm(paragraph).indexOf(norm(phrase));
  if (at < 0) return null;
  // The phrase as written in the paragraph, case and all.
  const exact = paragraph.slice(at, at + phrase.length);
  if (norm(exact) !== norm(phrase)) return null;
  // Most of its meaningful words have to be on the line.
  const pw = content(phrase);
  const lw = new Set(content(line.text));
  if (!pw.length) return null;
  const hit = pw.filter((w) => lw.has(w) || lw.has(w.replace(/s$/, "")) || lw.has(`${w}s`)).length;
  if (hit / pw.length < 0.6) return null;
  return { phrase: exact, line: line.text, section: line.section };
}

export interface Unsupported {
  /** Index of the paragraph in `paragraphs`. */
  p: number;
  /** The words, exactly as written in the paragraph. */
  phrase: string;
  /** Why, in one short sentence a candidate can act on. */
  why: string;
}

async function json<T>(model: string, content: string, max = 12000): Promise<T> {
  const completion = await openai.chat.completions.create({
    model,
    messages: [{ role: "user", content }],
    temperature: 0.3,
    max_completion_tokens: max,
    response_format: { type: "json_object" },
  });
  return JSON.parse(completion.choices[0].message.content || "{}") as T;
}

/**
 * Reads a letter against the resume and returns every statement about the candidate that no
 * line backs, or that says more than its line does. Used on what we write and on what the
 * candidate types.
 */
export async function checkLetter(lines: ResumeLine[], paragraphs: string[]): Promise<Unsupported[]> {
  if (!paragraphs.length) return [];
  const numbered = lines.map((l, i) => `${i + 1}. ${l.text}`).join("\n");
  const body = paragraphs.map((t, i) => `[${i + 1}] ${t}`).join("\n\n");
  const raw = await json<{ unsupported?: { paragraph?: number; phrase?: string; why?: string }[] }>(
    LETTER_MODEL,
    `You check a cover letter against the candidate's resume. A recruiter will read both side by side.

RESUME LINES:
${numbered}

LETTER PARAGRAPHS:
${body}

List every statement about the candidate that is NOT backed by a resume line, or that says MORE than its line:
- an employer, task, tool, number, degree, project or experience no line mentions;
- a duty from the job posting claimed as the candidate's experience;
- a stronger verb or level than the line ("built" or "led" when the line says "helped build"; "proficient" or "expert" when the line only lists the skill);
- a claimed soft skill or quality the resume doesn't show.
Do NOT list: the greeting, the sign-off, statements about the company or the job, plain interest in the role, or a statement that the candidate hasn't used something yet.

Quote the exact words from the paragraph (3 to 14 words). "why" is one short sentence to the candidate, e.g. "Your resume says you helped build them." or "This isn't on your resume."

Return JSON: {"unsupported": [{"paragraph": 1, "phrase": "...", "why": "..."}]}. Return {"unsupported": []} if everything is backed.`,
    8000
  );
  const out: Unsupported[] = [];
  for (const u of raw.unsupported || []) {
    const p = Number(u.paragraph) - 1;
    const text = paragraphs[p];
    if (!text || !u.phrase) continue;
    const at = norm(text).indexOf(norm(u.phrase));
    if (at < 0) continue;
    out.push({ p, phrase: text.slice(at, at + u.phrase.trim().length), why: (u.why || "This isn't on your resume.").trim().slice(0, 140) });
  }
  return out;
}

type RawLetter = { greeting?: string; paragraphs?: { text?: string; sources?: { phrase?: string; line?: number | string }[] }[]; signoff?: string };

export async function writeLetter(
  lines: ResumeLine[],
  posting: string,
  o: { name: string; company: string; role: string; tone: Tone; length: Length; gaps: string[] }
): Promise<{ content: string; letter: SourcedLetter }> {
  const ask = prompt(lines, posting, o);
  let raw = await json<RawLetter>(LETTER_MODEL, ask);
  const texts = () => (raw.paragraphs || []).filter((p) => p.text && p.text.trim().length > 20).map((p) => p.text!.trim());
  if (!texts().length) throw new Error("The letter came back empty.");

  // Read it back against the resume; one revision for anything it can't back.
  let flagged = await checkLetter(lines, texts());
  if (flagged.length) {
    const list = flagged.map((f) => `- Paragraph ${f.p + 1}: "${f.phrase}". ${f.why}`).join("\n");
    raw = await json<RawLetter>(
      LETTER_MODEL,
      `${ask}\n\nYOUR PREVIOUS LETTER:\n${JSON.stringify(raw)}\n\nThese statements aren't backed by the resume:\n${list}\n\nRewrite the letter without them: cut them, or bring each back to exactly what its resume line says. Keep everything else. Same JSON shape.`
    );
    if (!texts().length) throw new Error("The letter came back empty.");
    flagged = await checkLetter(lines, texts());
  }

  const body = (raw.paragraphs || []).filter((p) => p.text && p.text.trim().length > 20);
  const paragraphs: LetterParagraph[] = body.map((p, i) => {
    const text = p.text!.trim();
    const seen = new Set<string>();
    const sources = (p.sources || [])
      .map((s) => verify(text, s, lines))
      .filter((s): s is LetterSource => !!s && !seen.has(norm(s.phrase)) && !!seen.add(norm(s.phrase)));
    const unsupported = flagged.filter((f) => f.p === i).map(({ phrase, why }) => ({ phrase, why }));
    return { text, sources, ...(unsupported.length ? { unsupported } : {}) };
  });
  const greeting = (raw.greeting || `Dear ${o.company ? `${o.company} hiring team` : "hiring team"},`).trim();
  const signoff = (raw.signoff || `Sincerely,\n${o.name}`).trim();
  const content = [greeting, ...paragraphs.map((p) => p.text), signoff].join("\n\n");
  return { content, letter: { version: 2, paragraphs, gaps: o.gaps } };
}
