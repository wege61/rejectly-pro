import type { GeneratedCV } from "@/types/cv";
import type { CVBlock } from "@/lib/pdf/cvLayout";
import { annotate } from "@/lib/ats/annotate";
import { calculateDeterministicScore } from "@/lib/ats/deterministicScoring";
import { resumeText } from "@/lib/match/resumeText";
import { changedBlocks } from "./jobData";

/*
 * The story of a resume, told in the margin. Only what is true of these two texts: a note says
 * something was fixed only when the check failed on the upload and passes on the fix. A line is
 * called rewritten only when it isn't in the upload.
 */

export interface StoryNote {
  /** The line it is tied to: a block key of the page it sits beside. */
  key: string;
  b: string;
  s?: string;
}

type Target = "summary" | "row" | "number" | "skills" | "contact" | "bullet" | "heading" | "experience" | "education";

const FIXED: Record<string, { b: string; s: string; at: Target }> = {
  has_summary: { b: "A summary, from your own lines", s: "Nothing in it that isn't below.", at: "summary" },
  consistent_dates: { b: "Dates in one format", s: "An ATS sorts your jobs by them.", at: "row" },
  quantified_achievements: { b: "Your numbers, where you did the work", s: "A line with a number ranks higher.", at: "number" },
  has_skills: { b: "A Skills section it knows", s: "It looks for the heading.", at: "skills" },
  has_skills_listed: { b: "Skills on one plain line", s: "It picks them out one by one.", at: "skills" },
  single_column: { b: "One column", s: "A side column gets read into your job history.", at: "contact" },
  contact_in_body: { b: "Contact details on the page", s: "Headers and boxes often aren't read.", at: "contact" },
  has_email: { b: "Contact details complete", s: "It looks for them up top.", at: "contact" },
  has_phone: { b: "Contact details complete", s: "It looks for them up top.", at: "contact" },
  has_linkedin: { b: "Contact details complete", s: "It looks for them up top.", at: "contact" },
  no_pipes: { b: "No pipes between details", s: "Some read | as a column break.", at: "contact" },
  no_special_chars: { b: "Plain characters", s: "Symbols it couldn't read are gone.", at: "bullet" },
  standard_bullets: { b: "Plain bullets", s: "Fancy ones can come out as junk.", at: "bullet" },
  bullet_structure: { b: "One thing per bullet", s: "Short enough to scan.", at: "bullet" },
  no_creative_dividers: { b: "No decorative lines", s: "They read as noise.", at: "heading" },
  white_space: { b: "Room between sections", s: "So each reads as its own.", at: "heading" },
  has_experience: { b: "An Experience heading it knows", s: "It files your history under it.", at: "experience" },
  has_education: { b: "An Education heading it knows", s: "It files your degree under it.", at: "education" },
  word_count: { b: "Enough said about what you did", s: "It wants about 150 words or more.", at: "experience" },
};

/** Why each problem on the upload matters, under the red pen's note. */
export const WHY: Record<string, string> = {
  single_column: "An ATS reads it into your job history.",
  consistent_dates: "It can't tell how recent anything is.",
  quantified_achievements: "Lines with a number rank higher.",
  has_summary: "It's the first thing a recruiter reads.",
  has_skills: "It looks for the heading.",
  has_skills_listed: "It picks skills out one by one.",
  contact_in_body: "Headers and boxes often aren't read.",
  no_pipes: "Some read | as a column break.",
  no_special_chars: "They come out as junk.",
  standard_bullets: "They come out as junk.",
  bullet_structure: "Too long to scan.",
  no_creative_dividers: "They read as noise.",
  word_count: "It wants about 150 words or more.",
  has_experience: "It can't find your history.",
  has_education: "It can't find your degree.",
  has_linkedin: "Recruiters look for it next to your email.",
  has_email: "It can't reach you without it.",
  has_phone: "It looks for one up top.",
};

function target(blocks: CVBlock[], at: Target, changed: Set<string>): string | null {
  const sectionOf: string[] = [];
  let section = "";
  blocks.forEach((b, k) => {
    if (b.kind === "heading") section = String(b.section);
    sectionOf[k] = section;
  });
  const first = (test: (b: CVBlock, k: number) => boolean) => {
    const k = blocks.findIndex(test);
    return k === -1 ? null : String(k);
  };
  const heading = (s: string) => first((b) => b.kind === "heading" && b.section === s);
  switch (at) {
    case "contact":
      return "ct";
    case "summary":
      return first((b, k) => b.kind === "paragraph" && sectionOf[k] === "summary") ?? heading("summary");
    case "row":
      return first((b, k) => b.kind === "row" && sectionOf[k] === "experience") ?? heading("experience");
    case "skills": {
      const h = blocks.findIndex((b) => b.kind === "heading" && b.section === "skills");
      if (h === -1) return null;
      return blocks[h + 1] && blocks[h + 1].kind !== "heading" ? String(h + 1) : String(h);
    }
    case "number": {
      let fallback: string | null = null;
      for (let k = 0; k < blocks.length; k++) {
        const b = blocks[k];
        if (b.kind !== "bullets" || sectionOf[k] !== "experience") continue;
        for (let j = 0; j < b.items.length; j++) {
          if (!/\d/.test(b.items[j])) continue;
          const key = `${k}.${j}`;
          if (changed.has(key)) return key;
          fallback ??= key;
        }
      }
      return fallback;
    }
    case "bullet":
      return first((b) => b.kind === "bullets") ? `${first((b) => b.kind === "bullets")}.0` : null;
    case "heading":
      return first((b) => b.kind === "heading");
    case "experience":
      return heading("experience");
    case "education":
      return heading("education");
  }
}

/** What changed from the upload to the fix, and why: one note per thing, tied to its line. */
export function fixStory(cv: GeneratedCV, blocks: CVBlock[], original: string): { notes: StoryNote[]; changed: Set<string> } {
  const changed = new Set(changedBlocks(blocks, original).map((c) => c.key));
  const before = calculateDeterministicScore(original);
  const after = calculateDeterministicScore(resumeText(cv));
  const passes = new Set(Object.values(after.categories).flatMap((c) => c.checks.filter((x) => x.passed).map((x) => x.id)));
  const notes: StoryNote[] = [];
  const said = new Set<string>();
  Object.values(before.categories)
    .flatMap((c) => c.checks)
    .filter((c) => !c.passed && passes.has(c.id) && FIXED[c.id])
    .sort((a, b) => b.points - a.points)
    .forEach((c) => {
      const f = FIXED[c.id];
      if (said.has(f.b)) return;
      const key = target(blocks, f.at, changed);
      if (!key) return;
      said.add(f.b);
      notes.push({ key, b: f.b, s: f.s });
    });
  // Lines reworded that no check above speaks for: say how many, at the first one.
  const told = new Set(notes.map((n) => n.key));
  const rest = [...changed].filter((k) => k.includes(".") && !told.has(k));
  if (rest.length) {
    notes.push({
      key: rest[0],
      b: rest.length === 1 ? "A line rewritten as what you did" : `${rest.length} lines rewritten as what you did`,
      s: "Same facts, in words an ATS weighs.",
    });
  }
  return { notes, changed };
}

/** The red pen on the upload: each problem on its line, and why it matters. */
export function uploadStory(text: string): { score: number; notes: StoryNote[] } {
  const a = annotate(text);
  const seen = new Set<string>();
  const notes: StoryNote[] = [];
  a.notes.forEach((n) => {
    if (seen.has(n.text)) return;
    seen.add(n.text);
    notes.push({ key: String(n.line), b: n.text, s: WHY[n.id] });
  });
  return { score: a.score, notes };
}
