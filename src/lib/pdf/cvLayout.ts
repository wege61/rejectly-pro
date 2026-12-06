import type { GeneratedCV } from "@/types/cv";
import { detectLocale, CV_HEADINGS, PRESENT_MAP } from "@/lib/languageUtils";

/*
 * The one description of how a generated resume is laid out. renderCVPDF (jsPDF)
 * draws from these numbers, and the on-screen page (components/paper) draws the
 * same blocks in HTML, so what a user sees is what they download.
 * Units: millimetres on an A4 page, font sizes in points.
 */

export const PDF_MARGIN = { x: 18, y: 16 } as const;
export const PDF_PAGE = { width: 210, height: 297 } as const;

export const PDF_FONTS = {
  name: 22,
  section: 10.5,
  title: 10.5,
  subtitle: 9.5,
  date: 9,
  body: 9.5,
} as const;

/** Baseline-to-baseline distances at normal density. */
export const PDF_SPACING = {
  line: 4.4, // wrapped lines of one paragraph or bullet
  bullet: 5.2, // one bullet to the next
  entryGap: 3.5, // after each job, project, degree
  row: 4.8, // after a title row or subtitle row
  paragraph: 5, // summary, skills, languages lines
} as const;

export const PDF_COLORS = {
  main: "#1a1a1a",
  secondary: "#444444",
  light: "#666666",
  bullet: "#333333",
  contact: "#555555",
} as const;

/** The ATS optimizer's resumes are printed in ink, not a brand colour. */
export const INK = "#111111";

/** Section rules are the theme colour washed 75% towards white. */
export function ruleColor(theme: string): string {
  const h = theme.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  const mix = (c: number) => Math.round(c * 0.25 + 255 * 0.75);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}

const PRESENT_WORDS = ["present", "devam", "halen", "günümüz", ...Object.values(PRESENT_MAP).map((p) => p.toLowerCase())];

export const parseDateForSort = (dateStr?: string | null) => {
  if (!dateStr || dateStr.trim() === "") return 0;
  const lower = dateStr.toLowerCase();
  if (PRESENT_WORDS.some((word) => lower.includes(word))) return Infinity;
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d.getTime();
  const match = dateStr.match(/\d{4}/);
  if (match) return parseInt(match[0]) * 31556952000;
  return 0;
};

/** "Start — End", or whichever side exists. A missing end date is shown as missing, never as "Present". */
export const formatDateRange = (start?: string | null, end?: string | null) => {
  const s = start?.trim();
  const e = end?.trim();
  if (s && e) return s === e ? s : `${s} — ${e}`;
  return s || e || "";
};

/** The resume's language and its section headings. */
export function cvLocale(cv: GeneratedCV) {
  const experience = cv.experience || [];
  const allText = [cv.summary, ...experience.map((e) => `${e.title} ${(e.bullets || []).join(" ")}`)].join(" ");
  // Older CVs don't record their language, so fall back to detecting it.
  const lang = cv.language && CV_HEADINGS[cv.language] ? cv.language : detectLocale(allText);
  const L = { ...CV_HEADINGS["en"], ...(CV_HEADINGS[lang] || {}) };
  return { lang, L };
}

export function contactLine(cv: GeneratedCV): string {
  return [
    cv.contact?.email,
    cv.contact?.phone,
    cv.contact?.location,
    cv.contact?.linkedin?.replace(/^https?:\/\//, ""),
    cv.contact?.portfolio?.replace(/^https?:\/\//, ""),
  ]
    .filter(Boolean)
    .join("  •  ");
}

/* ------------------------------------------------------------------ */
/* The page as a list of blocks, in the order renderCVPDF draws them.  */
/* ------------------------------------------------------------------ */

export type SectionKey = "summary" | "experience" | "projects" | "education" | "certifications" | "leadership" | "skills" | "languages";

export type CVBlock =
  | { kind: "heading"; section: SectionKey; text: string }
  | { kind: "paragraph"; text: string }
  /** Bold left text (black), optional date on the right. */
  | { kind: "row"; left: string; right?: string }
  /** The line under a row: bold for company/organisation/role, plain for institution/issuer. */
  | { kind: "sub"; text: string; bold: boolean }
  | { kind: "bullets"; items: string[] }
  | { kind: "details"; text: string }
  | { kind: "entryEnd"; gap: "entry" | "education" | "cert" };

export function cvBlocks(cv: GeneratedCV): CVBlock[] {
  const { lang, L } = cvLocale(cv);
  const out: CVBlock[] = [];
  const heading = (section: SectionKey, text: string) => out.push({ kind: "heading", section, text: text.toLocaleUpperCase(lang) });
  const bullets = (b?: string[]) => {
    const items = (b || []).map((x) => x.trim()).filter(Boolean);
    if (items.length) out.push({ kind: "bullets", items });
  };
  const byEnd = <T extends { startDate?: string | null; endDate?: string | null }>(a: T, b: T) =>
    parseDateForSort(b.endDate || b.startDate) - parseDateForSort(a.endDate || a.startDate);

  if (cv.summary) {
    heading("summary", L.summary);
    out.push({ kind: "paragraph", text: cv.summary });
  }

  const experience = (cv.experience || []).filter((e) => e.title?.trim() || e.company?.trim());
  const projects = (cv.projects || []).filter((p) => p.name?.trim());
  const projectsUnderExperience = !cv.isEntryLevel && experience.length > 0 && projects.length > 0;

  const exp = () => {
    if (!experience.length) return;
    heading("experience", projectsUnderExperience ? L.experience : L.experience_only);
    [...experience].sort(byEnd).forEach((e) => {
      out.push({ kind: "row", left: e.title, right: formatDateRange(e.startDate, e.endDate) || undefined });
      const sub = [e.company, e.location].filter(Boolean).join(" • ");
      if (sub) out.push({ kind: "sub", text: sub, bold: true });
      bullets(e.bullets);
      out.push({ kind: "entryEnd", gap: "entry" });
    });
  };
  const proj = () => {
    if (!projects.length) return;
    if (!projectsUnderExperience) heading("projects", L.projects);
    projects.forEach((p) => {
      out.push({ kind: "row", left: p.name, right: formatDateRange(p.startDate, p.endDate) || undefined });
      const sub = [p.role, p.url].filter(Boolean).join(" • ");
      if (sub) out.push({ kind: "sub", text: sub, bold: true });
      bullets(p.bullets);
      out.push({ kind: "entryEnd", gap: "entry" });
    });
  };
  const education = () => {
    const valid = (cv.education || []).filter((e) => e.institution?.trim() || e.degree?.trim());
    if (!valid.length) return;
    heading("education", L.education);
    [...valid]
      .sort((a, b) => parseDateForSort(b.graduationDate) - parseDateForSort(a.graduationDate))
      .forEach((e) => {
        out.push({ kind: "row", left: [e.degree, e.fieldOfStudy].filter(Boolean).join(", "), right: formatDateRange(e.startDate, e.graduationDate) || undefined });
        const inst = [e.institution, e.location].filter(Boolean).join(", ");
        if (inst) out.push({ kind: "sub", text: inst, bold: false });
        if (e.details) out.push({ kind: "details", text: e.details });
        out.push({ kind: "entryEnd", gap: "education" });
      });
  };
  const certifications = () => {
    const valid = (cv.certifications || []).filter((c) => c.name?.trim());
    if (!valid.length) return;
    heading("certifications", L.certifications);
    valid.forEach((c) => {
      out.push({ kind: "row", left: c.name, right: c.date || undefined });
      const issuer = [c.issuer, c.credentialId ? `ID: ${c.credentialId}` : ""].filter(Boolean).join(" • ");
      if (issuer) out.push({ kind: "sub", text: issuer, bold: false });
      out.push({ kind: "entryEnd", gap: "cert" });
    });
  };
  const leadership = () => {
    const valid = (cv.leadership || []).filter((l) => l.title?.trim() || l.organization?.trim());
    if (!valid.length) return;
    heading("leadership", L.leadership);
    [...valid].sort(byEnd).forEach((l) => {
      out.push({ kind: "row", left: l.title, right: formatDateRange(l.startDate, l.endDate) || undefined });
      const sub = [l.organization, l.location].filter(Boolean).join(" • ");
      if (sub) out.push({ kind: "sub", text: sub, bold: true });
      bullets(l.bullets);
      out.push({ kind: "entryEnd", gap: "entry" });
    });
  };
  const skills = () => {
    const s = cv.skills?.technical || [];
    if (!s.length) return;
    heading("skills", L.skills);
    out.push({ kind: "paragraph", text: s.join("  •  ") });
  };
  const languages = () => {
    const valid = (cv.languages || []).filter((l) => l.language?.trim());
    if (!valid.length) return;
    heading("languages", L.languages);
    out.push({ kind: "paragraph", text: valid.map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language)).join("  •  ") });
  };

  // Entry-level candidates lead with education and projects; experienced
  // candidates lead with their work history.
  const order = cv.isEntryLevel
    ? [education, proj, exp, leadership, certifications, skills, languages]
    : [exp, proj, education, certifications, leadership, skills, languages];
  order.forEach((f) => f());
  return out;
}
