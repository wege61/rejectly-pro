import type { GeneratedCV } from "@/types/cv";
import { INK } from "@/lib/pdf/cvLayout";

/*
 * The free builder's page, as the visitor writes it: one field per thing on the page, dates as
 * typed. It becomes a GeneratedCV only to print or save (toSheet/fromSheet), so what is on the
 * page is never reshaped while it's being written.
 */

export interface Entry {
  title: string;
  org: string;
  place: string;
  dates: string;
  bullets: string[];
}
export interface School {
  school: string;
  degree: string;
  date: string;
}
export type Extra =
  | { id: "projects" | "leadership"; label: string; kind: "list"; items: Entry[] }
  | { id: "languages" | "certs"; label: string; kind: "line"; line: string };
export interface Sheet {
  name: string;
  email: string;
  phone: string;
  city: string;
  link: string;
  edu: School[];
  exp: Entry[];
  skills: string;
  extra: Extra[];
}

export const blankEntry = (): Entry => ({ title: "", org: "", place: "", dates: "", bullets: [""] });
export const blankSheet = (): Sheet => ({ name: "", email: "", phone: "", city: "", link: "", edu: [{ school: "", degree: "", date: "" }], exp: [blankEntry()], skills: "", extra: [] });

/** Maya Chen, an original person: the example written in grey on every empty line. */
export const EX = {
  name: "Maya Chen",
  email: "maya.chen@mail.com",
  phone: "(555) 014-2290",
  city: "Lakeside, CA",
  link: "linkedin.com/in/mayachen",
  edu: [{ school: "Lakeside University", degree: "B.S. Economics", date: "May 2026" }],
  exp: [{ title: "Data Analyst Intern", org: "Halden Analytics", place: "Lakeside, CA", dates: "June 2026 – August 2026", bullets: ["Built weekly sales reports in Tableau for a team of 8", "Cleaned 12,000 CRM records and removed 900 duplicates"] }],
  skills: "SQL, Python, Tableau, Excel",
};
/** The second of anything gets a plain hint instead. */
export const HINT = { school: "School", degree: "Degree", date: "When", title: "Role", org: "Where", place: "City", dates: "From – to", bullet: "What you did, with a number" };

export const EXTRAS: { id: Extra["id"]; label: string; kind: Extra["kind"]; ph?: string }[] = [
  { id: "projects", label: "Projects", kind: "list" },
  { id: "leadership", label: "Leadership", kind: "list" },
  { id: "languages", label: "Languages", kind: "line", ph: "English (native), Spanish (conversational)" },
  { id: "certs", label: "Certifications", kind: "line", ph: "Google Data Analytics Certificate, 2025" },
];

/** Start and end from one typed field: "June 2026 – August 2026", "2024 to Present", "May 2026". */
export function splitDates(s: string): [string, string] {
  const parts = s
    .split(/\s+(?:[–—-]|to)\s+|\s*[–—]\s*|(?<=\d)-(?=\d|[a-z])/i)
    .map((x) => x.trim())
    .filter(Boolean);
  return parts.length > 1 ? [parts[0], parts.slice(1).join(" ")] : ["", parts[0] || ""];
}
export const listOf = (s: string) =>
  s
    .split(/\s*[,•;]\s*/)
    .map((x) => x.trim())
    .filter(Boolean);
const joinDates = (a?: string | null, b?: string | null) => [a, b].map((x) => (x || "").trim()).filter(Boolean).join(" – ");
const t = (s?: string | null) => (s || "").trim();
const lines = (b: string[]) => b.map(t).filter(Boolean);

/** The page as it prints: blanks gone, education first (the builder is for people starting out). */
export function toCV(s: Sheet): GeneratedCV {
  const entry = (e: Entry) => {
    const [startDate, endDate] = splitDates(e.dates);
    return { startDate, endDate, bullets: lines(e.bullets) };
  };
  const list = (id: "projects" | "leadership") => {
    const x = s.extra.find((y) => y.id === id);
    return x && x.kind === "list" ? x.items.filter((e) => t(e.title) || t(e.org)) : [];
  };
  const line = (id: "languages" | "certs") => {
    const x = s.extra.find((y) => y.id === id);
    return x && x.kind === "line" ? listOf(x.line) : [];
  };
  return {
    contact: { name: t(s.name), email: t(s.email), phone: t(s.phone), location: t(s.city), linkedin: t(s.link) },
    summary: "",
    education: s.edu
      .filter((e) => t(e.school) || t(e.degree))
      .map((e) => {
        const [startDate, graduationDate] = splitDates(e.date);
        return { institution: t(e.school), degree: t(e.degree), startDate, graduationDate };
      }),
    experience: s.exp.filter((e) => t(e.title) || t(e.org)).map((e) => ({ title: t(e.title), company: t(e.org), location: t(e.place), ...entry(e) })),
    projects: list("projects").map((e) => ({ name: t(e.title), role: t(e.org), url: "", ...entry(e) })),
    leadership: list("leadership").map((e) => ({ title: t(e.title), organization: t(e.org), location: t(e.place), ...entry(e) })),
    skills: { technical: listOf(s.skills), soft: [] },
    languages: line("languages").map((x) => {
      const m = x.match(/^(.*?)\s*\((.*)\)\s*$/);
      return m ? { language: m[1], proficiency: m[2] } : { language: x, proficiency: "" };
    }),
    certifications: line("certs").map((name) => ({ name, issuer: "", date: "" })),
    isEntryLevel: true,
    themeColor: INK,
    language: "en",
  };
}

/** A resume kept by the builder before, back onto the page. */
export function fromCV(cv: GeneratedCV): Sheet {
  const s = blankSheet();
  const c = cv.contact || ({} as GeneratedCV["contact"]);
  Object.assign(s, { name: t(c.name), email: t(c.email), phone: t(c.phone), city: t(c.location), link: t(c.linkedin) });
  if (cv.education?.length) s.edu = cv.education.map((e) => ({ school: t(e.institution), degree: [e.degree, e.fieldOfStudy].map(t).filter(Boolean).join(", "), date: joinDates(e.startDate, e.graduationDate) }));
  const bl = (b?: string[]) => (b?.length ? b : [""]);
  if (cv.experience?.length) s.exp = cv.experience.map((e) => ({ title: t(e.title), org: t(e.company), place: t(e.location), dates: joinDates(e.startDate, e.endDate), bullets: bl(e.bullets) }));
  s.skills = [...(cv.skills?.technical || []), ...(cv.skills?.soft || [])].join(", ");
  if (cv.projects?.length) s.extra.push({ id: "projects", label: "Projects", kind: "list", items: cv.projects.map((p) => ({ title: t(p.name), org: t(p.role), place: "", dates: joinDates(p.startDate, p.endDate), bullets: bl(p.bullets) })) });
  if (cv.leadership?.length) s.extra.push({ id: "leadership", label: "Leadership", kind: "list", items: cv.leadership.map((l) => ({ title: t(l.title), org: t(l.organization), place: t(l.location), dates: joinDates(l.startDate, l.endDate), bullets: bl(l.bullets) })) });
  if (cv.languages?.length) s.extra.push({ id: "languages", label: "Languages", kind: "line", line: cv.languages.map((l) => (l.proficiency ? `${l.language} (${l.proficiency})` : l.language)).join(", ") });
  if (cv.certifications?.length) s.extra.push({ id: "certs", label: "Certifications", kind: "line", line: cv.certifications.map((x) => x.name).join(", ") });
  return s;
}

/** A sheet from storage or elsewhere, checked field by field. */
export function asSheet(v: unknown): Sheet | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Partial<Sheet>;
  if (typeof o.name !== "string" || !Array.isArray(o.edu) || !Array.isArray(o.exp)) return null;
  const b = blankSheet();
  return {
    ...b,
    ...o,
    edu: o.edu.length ? o.edu : b.edu,
    exp: o.exp.length ? o.exp.map((e) => ({ ...blankEntry(), ...e, bullets: e.bullets?.length ? e.bullets : [""] })) : b.exp,
    extra: Array.isArray(o.extra) ? o.extra : [],
  } as Sheet;
}

/* ---------------- the red pen: what an ATS would trip on, line by line ---------------- */

export interface Note {
  k: string;
  kind: "pen" | "pencil";
  b: string;
  s: string;
}
export const noteId = (n: Pick<Note, "k" | "b">) => `${n.k}|${n.b}`;

const WEAK = /^(helped|assisted|handled|responsible for|worked on|duties included|tasked with|participated in)\b/i;
const DATE = /^((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? \d{4}|\d{4}|present|current|now)$/i;
const datesRead = (s: string) =>
  s
    .split(/\s+(?:–|—|-|to)\s+|\s*[–—]\s*/i)
    .filter((x) => x.trim())
    .every((x) => DATE.test(x.trim()) || /^expected\s/i.test(x.trim()));

export function rules(s: Sheet): Note[] {
  const n: Note[] = [];
  const on = (k: string, ok: unknown, kind: Note["kind"], b: string, sub: string) => {
    if (!ok) n.push({ k, kind, b, s: sub });
  };
  if (s.name.trim()) {
    on("name", /\S+\s+\S+/.test(s.name.trim()), "pen", "Your full name.", "First and last, the way you sign forms.");
    on("email", /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s.email.trim()), "pen", "No email an ATS can find.", "Recruiters reply to the email on the page.");
    if (!s.phone.trim()) on("phone", false, "pencil", "A phone number?", "Most forms ask for one anyway.");
    else on("phone", (s.phone.match(/\d/g) || []).length >= 7, "pen", "That isn’t a phone number.", "An ATS reads the digits.");
  }
  s.edu.forEach((e, i) => {
    if (!e.school.trim()) return;
    const k = `edu.${i}.date`;
    if (!e.date.trim()) on(k, false, "pencil", "When?", "The month and year you finish is enough.");
    else on(k, datesRead(e.date), "pen", "Write it as May 2026.", "An ATS can’t place a date it can’t read.");
  });
  const roles = (sec: string, arr: Entry[]) =>
    arr.forEach((e, i) => {
      if (!(e.title.trim() || e.org.trim())) return;
      const dk = `${sec}.${i}.dates`;
      if (!e.dates.trim()) on(dk, sec === "projects", "pen", "No dates.", "An ATS sorts your roles by them.");
      else on(dk, datesRead(e.dates), "pen", "Write it as June 2026.", "Some ATS read 6/2026 as nothing.");
      e.bullets.forEach((b, j) => {
        const v = b.trim();
        const k = `${sec}.${i}.b.${j}`;
        if (!v) return;
        if (v.split(/\s+/).length < 3) return on(k, false, "pen", "Say what you did.", "A full line: what, for whom, how much.");
        const weak = WEAK.test(v);
        const two = /^(responsible for|worked on|duties included|tasked with|participated in)/i.test(v);
        on(k, !weak, "pen", `“${v.split(/\s+/).slice(0, two ? 2 : 1).join(" ")}” hides what you did.`, "Start with what you did: Built, Cleaned, Led.");
        const me = /^(i|my)\b/i.test(v);
        if (!weak) on(k, !me, "pen", "Drop the “I”.", "Every line is about you already.");
        if (!weak && !me) on(k, /\d/.test(v), "pencil", "How many? How much?", "A number makes a line land.");
        on(k, v.length <= 190, "pen", "Two lines at most.", "Long lines get skimmed, then skipped.");
      });
    });
  roles("exp", s.exp);
  s.extra.forEach((x) => x.kind === "list" && roles(x.id, x.items));
  if (s.name.trim() && s.exp.some((e) => e.title.trim())) on("skills", s.skills.trim(), "pen", "No skills line.", "Most ATS filters search this line first.");
  return n;
}
