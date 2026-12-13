/*
 * /blog: "I'm stuck on …". Each topic is the reader's problem, not our category,
 * with a one-sentence answer and its guides by slug, hand-picked, the first one
 * being the guide to start with. A slug that isn't published is skipped; every
 * guide is still listed under "my resume".
 */

export interface Topic {
  key: string;
  /** The words after "I'm stuck on". */
  word: string;
  /** The short answer, before any reading. */
  ans: string;
  slugs: string[];
}

/** The guide to start with when nothing is picked (an editor's pick, not the newest post). */
export const ALL_FEATURED = "how-ats-parses-your-resume";

/** The guides shown first, in this order, when nothing is picked. */
export const START_WITH = [
  "ats-resume-format-template-2026",
  "why-not-getting-interviews",
  "how-to-get-a-job-without-experience",
  "resume-sections-that-matter",
  "should-you-customize-resume-every-job",
  "how-to-recover-after-bad-interview-answer",
  "harsh-truth-entry-level-jobs-2026",
];

export const TOPICS: Topic[] = [
  {
    key: "keywords",
    word: "keywords",
    ans: "Use the words the job post uses, but only where you really did the thing.",
    slugs: [
      "ats-resume-keywords-guide",
      "resume-keyword-stuffing-vs-optimization",
      "resume-keywords-by-industry-ats",
      "how-to-reverse-engineer-job-descriptions",
      "should-you-customize-resume-every-job",
      "resume-keywords-ultimate-guide-ats-2025",
    ],
  },
  {
    key: "ats",
    word: "the ATS",
    ans: "It pulls the text out of your file, sorts it under headings it knows, and lets a recruiter search it. Columns, tables and pictures are where it goes wrong.",
    slugs: [
      "how-ats-parses-your-resume",
      "ats-resume-format-template-2026",
      "what-is-ats-why-resume-gets-rejected",
      "free-ats-resume-checker-how-to-check-score",
      "resume-sections-that-matter",
      "how-to-beat-ats-2026-complete-guide",
      "resume-vs-cv-difference",
      "perfect-resume-guide-2025",
    ],
  },
  {
    key: "replies",
    word: "getting no replies",
    ans: "Check the match before sending more: each resume should use the words of the post it goes to.",
    slugs: [
      "why-not-getting-interviews",
      "why-applying-to-more-jobs-is-not-the-solution",
      "should-you-customize-resume-every-job",
      "10-resume-mistakes-costing-job-interviews",
      "linkedin-profile-optimization-guide",
      "how-to-write-compelling-cover-letter",
      "how-to-write-cover-letter-gets-hired-2025",
    ],
  },
  {
    key: "interviews",
    word: "interviews",
    ans: "Prepare stories, not lines: what happened, what you did, how it ended.",
    slugs: [
      "how-to-recover-after-bad-interview-answer",
      "tech-interview-preparation-guide",
      "salary-negotiation-guide-get-pay-you-deserve",
    ],
  },
  {
    key: "market",
    word: "the job market",
    ans: "Entry-level hiring has slowed. What you control is how well each application matches its post.",
    slugs: [
      "harsh-truth-entry-level-jobs-2026",
      "how-to-get-a-job-without-experience",
      "ultimate-guide-bypassing-ats-first-job",
      "career-mistakes-in-your-20s",
      "resume-with-career-gaps",
      "how-to-find-remote-work-jobs",
    ],
  },
];

/*
 * Four published titles promise to beat or get past an ATS, which we don't
 * claim. Until the posts are renamed, the site shows these titles instead.
 */
const SHOWN_TITLE: Record<string, string> = {
  "ultimate-guide-bypassing-ats-first-job": "A First-Job Resume an ATS Can Read (2026)",
  "resume-keywords-by-industry-ats": "Resume Keywords by Industry (50+ Examples)",
  "how-to-beat-ats-2026-complete-guide": "How ATS Works in 2026: The Complete Guide",
  "resume-keywords-ultimate-guide-ats-2025": "Resume Keywords: The Complete Guide (2025)",
};

export const guideTitle = (slug: string, title: string) => SHOWN_TITLE[slug] ?? title;

/** Only what the index shows; article bodies never reach the browser. */
export interface GuideListItem {
  slug: string;
  title: string;
  excerpt: string;
  image: string | null;
  imageAlt: string | null;
  category: string | null;
  date: string;
  minutes: number | null;
}
