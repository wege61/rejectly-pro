import type { SupabaseClient } from "@supabase/supabase-js";
import { openai, AI_MODEL } from "@/lib/ai/client";
import { postingAsks } from "./postingAsks";

/*
 * "The asks": a posting broken into what it asks for, each answered by the line of the
 * resume that answers it. Everything shown is a quote: the ask is copied from the posting
 * and the answer is copied from the resume, and both are checked against the source text
 * before they are kept. An ask whose answer can't be found in the resume is dropped rather
 * than shown as missing, so the page never says "nothing answers this" when something does.
 * The summary at the top of a resume is the candidate describing themselves: it is never
 * proof. An ask only the summary answers is shown as unanswered, with a note saying so.
 */

export interface Ask {
  group: string;
  ask: string;
  required: boolean;
  /** The resume line that answers it, exactly as written, or null when nothing does. */
  answer: string | null;
  /** The words inside `answer` to highlight. */
  mark: string | null;
  section: string | null;
  /** The model said something answers it, but we couldn't find that line. Shown without a verdict. */
  unverified?: boolean;
  /** Only the summary claims it: no line of work, project or education shows it. */
  summaryOnly?: boolean;
}

export interface Asks {
  version: 3;
  company: string;
  role: string;
  location: string;
  asks: Ask[];
}

const MAX_ASKS = 10;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

const words = (s: string) => norm(s).match(/[a-z0-9+#.]+/g) ?? [];

const BULLET = /^[\s•●▪◦‣*\-–—·]+/;

/** Lines of a document, without bullets, longest-first ties broken by order. */
function linesOf(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(BULLET, "").trim())
    .filter((l) => l.length > 1);
}

const HEAD = /^(summary|professional summary|profile|professional profile|objective|career objective|about me|about|experience|work experience|professional experience|employment|projects|education|skills|technical skills|certifications|activities|leadership|volunteer\w*|languages|awards|interests)\s*:?$/i;
const SUMMARY = /^(summary|professional summary|profile|professional profile|objective|career objective|about me|about)\s*:?$/i;

/** The lines under the resume's summary, profile or objective heading. */
function summaryLines(text: string): Set<string> {
  const out = new Set<string>();
  let inSummary = false;
  for (const l of linesOf(text)) {
    if (l.length < 40 && HEAD.test(l)) {
      inSummary = SUMMARY.test(l);
      continue;
    }
    if (inSummary) out.add(norm(l));
  }
  return out;
}

/** The line of `text` that `quote` was taken from, or null if it isn't really there. */
function findLine(text: string, quote: string, minOverlap: number, skip?: Set<string>): string | null {
  const q = norm(quote.replace(BULLET, ""));
  if (!q) return null;
  const lines = linesOf(text).filter((l) => !skip?.has(norm(l)));
  const exact = lines.find((l) => norm(l).includes(q) || (q.includes(norm(l)) && norm(l).length > 12));
  if (exact) return exact;
  const qw = new Set(words(q));
  if (qw.size < 3) return null;
  let best: string | null = null;
  let bestScore = 0;
  for (const l of lines) {
    const lw = new Set(words(l));
    let hit = 0;
    qw.forEach((w) => lw.has(w) && hit++);
    const score = hit / qw.size;
    if (score > bestScore) {
      bestScore = score;
      best = l;
    }
  }
  return bestScore >= minOverlap ? best : null;
}

/** The words of `mark` as they are written in `line`, or null. */
function findMark(line: string, mark: string | null | undefined): string | null {
  if (!mark) return null;
  const i = line.toLowerCase().indexOf(mark.toLowerCase().trim());
  return i >= 0 ? line.slice(i, i + mark.trim().length) : null;
}

export { postingAsks };

const RULES = `- "answer" is a quote from the resume: ONE line, copied exactly, character for character. Never paraphrase, never merge two lines.
- Only give an answer that genuinely shows the ask. A related word is not enough. If nothing in the resume shows it, use null.
- The posting is not evidence. Only the resume is.
- The summary, profile or objective at the top of the resume is the candidate describing themselves. It is not evidence: never answer with a line from it. Answer with a line of experience, projects, education or skills, or null.
- If the only place the skill appears is a skills list, still give that line and use section "skills".
- "required" is false when the posting calls it a plus, nice to have, preferred or bonus.`;

const ANSWER_SHAPE = `"required": <true|false>,
      "answer": "<ONE line copied word for word from the resume that shows the candidate does this, or null>",
      "mark": "<the few words inside answer that match the ask, copied exactly, or null>",
      "section": "<experience|projects|education|skills|summary|other, where the answer line sits>"`;

/** The model answers asks we already read from the posting. */
export function answerPrompt(resume: string, posting: string, asks: string[]) {
  return `You compare a job posting's asks with a candidate's resume.

Return JSON:
{
  "company": "<the hiring company's name, or \\"\\">",
  "role": "<the job title>",
  "location": "<city/remote as written, or \\"\\">",
  "answers": [
    {
      "id": <the ask's number>,
      ${ANSWER_SHAPE}
    }
  ]
}

Give one answer for every ask, in order.
${RULES}

ASKS:
${asks.map((a, i) => `${i + 1}. ${a}`).join("\n")}

RESUME:
"""
${resume.slice(0, 12000)}
"""

JOB POSTING:
"""
${posting.slice(0, 12000)}
"""`;
}

/** For postings written as prose: the model finds the asks too. */
export function asksPrompt(resume: string, posting: string) {
  return `You compare a job posting with a candidate's resume.

Return JSON:
{
  "company": "<the hiring company's name, or \\"\\">",
  "role": "<the job title>",
  "location": "<city/remote as written, or \\"\\">",
  "asks": [
    {
      "group": "<the posting's own heading this ask sits under, or \\"\\">",
      "ask": "<ONE requirement or duty, copied word for word from the posting>",
      ${ANSWER_SHAPE}
    }
  ]
}

Rules:
- List EVERY duty and requirement in the posting, up to ${MAX_ASKS}, in the posting's order. Do not skip any.
- Skip benefits, salary, "about us", how to apply, and equal-opportunity text.
- "ask" is a quote from the posting. Copy it exactly.
${RULES}

RESUME:
"""
${resume.slice(0, 12000)}
"""

JOB POSTING:
"""
${posting.slice(0, 12000)}
"""`;
}

interface RawAnswer {
  id?: number;
  group?: string;
  ask?: string;
  required?: boolean;
  answer?: string | null;
  mark?: string | null;
  section?: string | null;
}

async function ask<T>(content: string): Promise<T> {
  const completion = await openai.chat.completions.create({
    model: AI_MODEL,
    messages: [{ role: "user", content }],
    temperature: 0,
    max_completion_tokens: 3000,
    response_format: { type: "json_object" },
  });
  return JSON.parse(completion.choices[0].message.content || "{}") as T;
}

/**
 * The answer as the resume really has it. If the quoted line isn't there, the marked words
 * are looked for instead; if neither is, nothing is claimed (the ask shows as unanswered
 * only if the model also said so, otherwise the claim is dropped as unverifiable).
 */
function verify(resume: string, a: RawAnswer): { answer: string | null; mark: string | null; ok: boolean; summaryOnly?: boolean } {
  if (!a.answer) return { answer: null, mark: null, ok: true };
  const summary = summaryLines(resume);
  const quoted = findLine(resume, a.answer, 0.75);
  const inSummary = a.section === "summary" || (!!quoted && summary.has(norm(quoted)));
  // Elsewhere on the resume: the quoted line, or failing that a line holding the marked words.
  let line = findLine(resume, a.answer, 0.75, summary);
  if (!line && a.mark && a.mark.trim().length > 2) {
    const m = a.mark.toLowerCase().trim();
    line = linesOf(resume).find((l) => !summary.has(norm(l)) && l.toLowerCase().includes(m)) ?? null;
  }
  if (line) return { answer: line, mark: findMark(line, a.mark), ok: true };
  // Only the summary says it: shown as unanswered, and the note says why.
  if (inSummary) return { answer: null, mark: null, ok: true, summaryOnly: true };
  return { answer: null, mark: null, ok: false };
}

const OPTIONAL = /\b(a plus|nice to have|nice-to-have|preferred|bonus|optional|ideally)\b/i;

export async function buildAsks(resume: string, posting: string): Promise<Asks> {
  const listed = postingAsks(posting).slice(0, MAX_ASKS);
  const asks: Ask[] = [];
  let head: { company?: string; role?: string; location?: string };

  if (listed.length >= 3) {
    const raw = await ask<{ company?: string; role?: string; location?: string; answers?: RawAnswer[] }>(
      answerPrompt(resume, posting, listed.map((l) => l.ask))
    );
    head = raw;
    const byId = new Map((raw.answers ?? []).map((a) => [Number(a.id), a]));
    listed.forEach((l, i) => {
      const a = byId.get(i + 1) ?? {};
      const v = verify(resume, a);
      asks.push({
        group: l.group.slice(0, 60),
        ask: l.ask,
        // The posting's own words decide, not the model: a duty is required unless the posting says otherwise.
        required: !OPTIONAL.test(l.ask) && !OPTIONAL.test(l.group),
        // An answer we couldn't find in the resume is not shown as "nothing answers this".
        answer: v.answer,
        mark: v.mark,
        section: v.answer ? a.section || null : null,
        ...(v.ok ? {} : { unverified: true }),
        ...(v.summaryOnly ? { summaryOnly: true } : {}),
      });
    });
  } else {
    const raw = await ask<{ company?: string; role?: string; location?: string; asks?: RawAnswer[] }>(asksPrompt(resume, posting));
    head = raw;
    const seen = new Set<string>();
    for (const a of raw.asks ?? []) {
      if (!a?.ask) continue;
      const line = findLine(posting, a.ask, 0.8);
      if (!line || seen.has(norm(line))) continue;
      const v = verify(resume, a);
      if (!v.ok) continue;
      seen.add(norm(line));
      asks.push({
        group: (a.group || "").trim().slice(0, 60),
        ask: line.length > 220 ? a.ask.trim() : line,
        required: a.required !== false,
        answer: v.answer,
        mark: v.mark,
        section: v.answer ? a.section || null : null,
        ...(v.summaryOnly ? { summaryOnly: true } : {}),
      });
      if (asks.length >= MAX_ASKS) break;
    }
  }

  return {
    version: 3,
    company: (head.company || "").trim().slice(0, 80),
    role: (head.role || "").trim().slice(0, 100),
    location: (head.location || "").trim().slice(0, 80),
    asks,
  };
}

/**
 * Before there is a resume: the company, the role and the posting's own list items, unanswered.
 * The items are read straight from the text; only the company and role come from the model.
 */
export async function postingHead(posting: string): Promise<{ company: string; role: string; location: string; asks: { group: string; ask: string }[] }> {
  const raw = await ask<{ company?: string; role?: string; location?: string }>(
    `From this job posting, give the company name, the job title and the location, as JSON: {"company": "", "role": "", "location": ""}. Use "" for anything the posting doesn't say.\n\nPOSTING:\n${posting.slice(0, 8000)}`
  ).catch(() => ({}) as { company?: string; role?: string; location?: string });
  return {
    company: (raw.company || "").trim().slice(0, 80),
    role: (raw.role || "").trim().slice(0, 100),
    location: (raw.location || "").trim().slice(0, 80),
    asks: postingAsks(posting).slice(0, MAX_ASKS),
  };
}

/** The report's asks, built once and kept in score_breakdown.asks. */
export async function getOrBuildAsks(supabase: SupabaseClient, userId: string, reportId: string): Promise<Asks | null> {
  const { data: report } = await supabase
    .from("reports")
    .select("id, job_ids, score_breakdown, cv:documents!cv_id(text)")
    .eq("id", reportId)
    .eq("user_id", userId)
    .single();
  if (!report) return null;

  const breakdown = (report.score_breakdown || {}) as Record<string, unknown>;
  const cached = breakdown.asks as Asks | undefined;
  if (cached?.version === 3) return cached;

  const cv = report.cv as unknown as { text?: string } | null;
  const jobIds = (report.job_ids as string[]) || [];
  const { data: jobs } = await supabase.from("documents").select("text").in("id", jobIds).eq("user_id", userId).eq("type", "job");
  const posting = (jobs || []).map((j) => j.text).join("\n\n");
  if (!cv?.text || !posting) return null;

  const asks = await buildAsks(cv.text, posting);
  await supabase
    .from("reports")
    .update({ score_breakdown: { ...breakdown, asks } })
    .eq("id", reportId)
    .eq("user_id", userId);
  return asks;
}
