import { blankEntry, blankSheet, type Entry, type Sheet } from "./sheet";

/*
 * An old resume's text (as /api/ats/parse extracts it) back onto the builder's page. No model:
 * headings split it into sections, a line with dates opens a role, bullet characters and verbs
 * make its lines. What it can't place goes nowhere rather than somewhere wrong; the red pen then
 * shows what's missing.
 */

const HEAD: [RegExp, string][] = [
  [/^(education|academic background|academics)$/i, "edu"],
  [/^((work|professional|relevant|internship)\s+)?(experience|employment|work history|internships?)$/i, "exp"],
  [/^((academic|personal|selected|technical)\s+)?projects?$/i, "projects"],
  [/^(leadership|activities|extracurricular( activities)?|volunteer(ing)?( experience)?|leadership (and|&) (activities|involvement|volunteering)|involvement)$/i, "leadership"],
  [/^((technical|core|key)\s+)?(skills|competencies|skills (and|&) (tools|interests|languages)|tools)$/i, "skills"],
  [/^(certifications?|licenses?( (and|&) certifications?)?|certificates?)$/i, "certs"],
  [/^languages?$/i, "languages"],
  [/^(summary|profile|professional summary|objective|about( me)?)$/i, "summary"],
  [/^(awards?|honors?( (and|&) awards?)?|interests|references|publications|coursework|relevant coursework)$/i, "other"],
];
const sectionOf = (line: string) => {
  const h = line.replace(/[:\s]+$/, "").trim();
  if (h.length > 48 || h.split(/\s+/).length > 5) return null;
  return HEAD.find(([re]) => re.test(h))?.[1] ?? null;
};

const MON = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const ONE = `(?:${MON}\\s+\\d{4}|\\d{1,2}\\/\\d{2,4}|\\d{4}|present|current|now|expected\\s+${MON}\\s+\\d{4})`;
const RANGE = new RegExp(`${ONE}(?:\\s*(?:–|—|-|to)\\s*${ONE})?`, "i");
const BULLET = /^\s*[•●○◦▪▫■□‣⁃∙·*–—-]\s*/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const LINK = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[\w-]+|github\.com\/[\w-]+)\/?/i;
const CITY = /\b[A-Z][a-zA-Z .'-]+,\s*(?:[A-Z]{2}|[A-Z][a-z]+)\b/;
const SPLIT = /\s*(?:\||·|•|,|\s[–—-]\s)\s*/;

/** The dates on a line, and the line without them. */
function datesIn(line: string): [string, string] {
  const m = line.match(RANGE);
  if (!m || !/\d|present|current/i.test(m[0])) return ["", line];
  const rest = (line.slice(0, m.index) + " " + line.slice(m.index! + m[0].length)).replace(/\s*[|,·–—-]\s*$/, "").replace(/^\s*[|,·–—-]\s*/, "").replace(/\s{2,}/g, " ").trim();
  return [m[0].replace(/\s*(?:–|—|-|to)\s*/i, " – ").trim(), rest];
}
const isBullet = (l: string) => BULLET.test(l);
const clean = (l: string) => l.replace(BULLET, "").trim();

export function readResume(text: string): Sheet {
  const s = blankSheet();
  const all = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  // the head: everything before the first heading
  const first = all.findIndex((l) => sectionOf(l));
  const dateOnly = (l: string) => {
    const [d, rest] = datesIn(l);
    return !!d && !rest.replace(/^expected\b/i, "").trim();
  };
  // right-aligned dates some PDFs give first, in page order: they go to the entries that have none
  const loose = (first < 0 ? [] : all.slice(0, first)).filter(dateOnly).map((l) => datesIn(l)[0]);
  const head = (first < 0 ? all.slice(0, 6) : all.slice(0, first)).filter((l) => !dateOnly(l));
  const headText = head.join(" | ");
  s.email = headText.match(EMAIL)?.[0] || text.match(EMAIL)?.[0] || "";
  s.phone = (headText.match(PHONE)?.[0] || "").trim();
  s.link = (headText.match(LINK)?.[0] || "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  const rest = head.flatMap((l) => l.split(/\s*[|·•]\s*/)).filter((p) => !EMAIL.test(p) && !PHONE.test(p) && !LINK.test(p));
  s.name = rest.find((p) => /^[\p{L}][\p{L}'.-]*(\s+[\p{L}][\p{L}'.-]*){0,3}$/u.test(p) && !CITY.test(p)) || "";
  s.city = rest.map((p) => p.match(CITY)?.[0]).find(Boolean) || "";

  // the body, section by section
  const secs: { id: string; lines: string[] }[] = [];
  for (const l of first < 0 ? [] : all.slice(first)) {
    const id = sectionOf(l);
    if (id) secs.push({ id, lines: [] });
    else secs[secs.length - 1]?.lines.push(l);
  }

  const entries = (lines: string[]): Entry[] => {
    const out: Entry[] = [];
    let cur: Entry | null = null;
    let inBullets = false;
    for (const raw of lines) {
      const words = raw.split(" ").length;
      // a line of the role: a bullet, or a sentence once the role has its title and place of work
      const sentence = !!cur?.title && words > 6 && !RANGE.test(raw) && (!!cur.org || !(CITY.test(raw) || raw.includes("|")));
      if (isBullet(raw) || sentence) {
        if (!cur) out.push((cur = blankEntry()));
        cur.bullets = cur.bullets.filter(Boolean).concat(clean(raw));
        inBullets = true;
        continue;
      }
      // a line that wraps on from the last bullet
      if (cur && inBullets && /^[a-z(&%0-9]/.test(raw)) {
        cur.bullets[cur.bullets.length - 1] += " " + raw;
        continue;
      }
      const [dates, without] = datesIn(raw);
      const parts = without.split(SPLIT).filter(Boolean);
      // a new role: after the last one's lines, or when this line has its own dates and the last role has them already
      if (!cur || inBullets || (dates && cur.dates)) {
        out.push((cur = blankEntry()));
        inBullets = false;
      }
      if (dates && !cur.dates) cur.dates = dates;
      if (!parts.length) continue;
      if (!cur.title) {
        cur.title = parts[0];
        if (parts[1] && !cur.org) cur.org = parts[1];
        if (parts[2] && !cur.place) cur.place = parts.slice(2).join(", ");
      } else if (!cur.org) {
        cur.org = parts[0];
        if (parts[1]) cur.place = parts.slice(1).join(", ");
      } else if (!cur.place && CITY.test(without)) cur.place = without;
      else {
        cur.bullets = cur.bullets.filter(Boolean).concat(without);
        inBullets = true;
      }
    }
    return out.filter((e) => e.title || e.org || e.bullets.some(Boolean)).map((e) => ({ ...e, bullets: e.bullets.length ? e.bullets : [""] }));
  };

  for (const { id, lines } of secs) {
    if (id === "exp") {
      const e = entries(lines);
      if (e.length) s.exp = s.exp.filter((x) => x.title || x.org).concat(e);
    } else if (id === "projects" || id === "leadership") {
      const e = entries(lines);
      if (e.length) s.extra.push({ id, label: id === "projects" ? "Projects" : "Leadership", kind: "list", items: e });
    } else if (id === "edu") {
      const schools: Sheet["edu"] = [];
      for (const raw of lines) {
        const [date, without] = datesIn(clean(raw));
        const isSchool = /universit|college|school|institut|academy|polytechnic/i.test(without);
        const isDegree = /\b(b\.?\s?[as]\.?|b\.?sc|ba|bs|m\.?\s?[as]\.?|msc|mba|ph\.?d|associate|bachelor|master|diploma|minor|major)\b/i.test(without);
        let cur = schools[schools.length - 1];
        if (!cur || (isSchool && cur.school) || (isDegree && cur.degree && !isSchool)) schools.push((cur = { school: "", degree: "", date: "" }));
        if (date && !cur.date) cur.date = date;
        if (!without) continue;
        if (isSchool && !cur.school) cur.school = without.split(SPLIT)[0];
        else if (!cur.degree && (isDegree || cur.school)) cur.degree = without;
        else if (!cur.school) cur.school = without;
      }
      const got = schools.filter((x) => x.school || x.degree);
      if (got.length) s.edu = got;
    } else if (id === "skills") {
      s.skills = lines
        .map((l) => clean(l).replace(/^[\p{L} &/]{2,30}:\s*/u, ""))
        .join(", ")
        .replace(/\s*[•·|;]\s*/g, ", ")
        .replace(/\s*,\s*(,\s*)+/g, ", ");
    } else if (id === "languages" || id === "certs") {
      const line = lines.map(clean).join(", ");
      if (line) s.extra.push({ id, label: id === "languages" ? "Languages" : "Certifications", kind: "line", line });
    }
  }
  if (loose.length) {
    const take = () => loose.shift() || "";
    for (const { id } of secs) {
      if (id === "edu") s.edu.forEach((e) => !e.date && (e.date = take()));
      else if (id === "exp") s.exp.forEach((e) => !e.dates && (e.dates = take()));
      else {
        const x = s.extra.find((y) => y.id === id);
        if (x && x.kind === "list") x.items.forEach((e) => !e.dates && (e.dates = take()));
      }
    }
  }
  return s;
}
