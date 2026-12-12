import type { RoleStory, V } from "./types";

/*
 * A story's page at each pass, as blocks. The sheet renders these blocks and the
 * scorer and the search read their text, so what you see is what gets scored
 * and searched. Kept free of the scorer so the browser can use it.
 *  k = 1 readable · 2 searchable · 3 worth reading
 */

export type Blk =
  | { t: "name"; s: string }
  | { t: "head"; s: string }
  | { t: "ctc"; s: string; c?: boolean }
  | { t: "h"; s: string }
  | { t: "p"; s: string; c?: boolean }
  | { t: "row"; l: string; r: string }
  | { t: "sub"; s: string }
  | { t: "li"; s: string }
  | { t: "sk"; l: string; s: string };

const v = (f: V, on: boolean) => (on ? f.a : f.b);

export function storyDoc(s: RoleStory, k: 1 | 2 | 3): Blk[] {
  const w = k >= 2;
  const p = k >= 3;
  const out: Blk[] = [];
  out.push({ t: "name", s: w ? s.name : s.nameB ?? s.name });
  out.push({ t: "head", s: v(s.head, w) });
  out.push({ t: "ctc", s: s.contact.join("  •  "), c: k === 1 });
  out.push({ t: "h", s: "Summary" }, { t: "p", s: v(s.sum, p) });
  if (s.lic) {
    out.push({ t: "h", s: "License and certification" });
    if (w) for (const [l, r] of s.lic.a) out.push({ t: "row", l, r });
    else out.push({ t: "p", s: s.lic.b });
  }
  out.push({ t: "h", s: "Education" });
  for (const e of s.edu) {
    out.push({ t: "row", l: v(e.deg, w), r: v(e.d, w) }, { t: "sub", s: `${e.org}, ${e.loc}` });
    if (p && e.x.a) out.push({ t: "p", s: e.x.a });
  }
  if (s.rot) {
    out.push({ t: "h", s: "Clinical rotations" });
    if (w) {
      for (const [unit, site, hrs, what] of s.rot.a) {
        out.push({ t: "row", l: `${unit}, ${site}`, r: hrs });
        if (p && what) out.push({ t: "li", s: what });
      }
    } else out.push({ t: "p", s: s.rot.b });
  }
  out.push({ t: "h", s: "Experience" });
  for (const e of s.exp) {
    out.push({ t: "row", l: v(e.t, w), r: v(e.d, w) }, { t: "sub", s: `${e.org}, ${e.loc}` });
    for (const x of p ? e.k.a : e.k.b) out.push({ t: "li", s: x });
  }
  const pj = s.proj.filter((q) => p || q.t.b);
  if (pj.length) {
    out.push({ t: "h", s: "Projects" });
    for (const q of pj) {
      out.push({ t: "row", l: v(q.t, w) || q.t.a, r: v(q.d, w) });
      for (const x of p ? q.k.a : q.k.b) out.push({ t: "li", s: x });
    }
  }
  out.push({ t: "h", s: "Skills" });
  if (w) for (const [l, x] of s.skills.a) out.push({ t: "sk", l, s: x });
  else out.push({ t: "p", s: s.skills.b, c: k === 1 });
  const cert = v(s.certs, w);
  if (cert) out.push({ t: "h", s: "Certifications" }, { t: "p", s: cert });
  if (!p && s.extra.b.length) out.push({ t: "h", s: "Activities" }, { t: "p", s: s.extra.b.join(", ") });
  return out;
}

/** The text a parser pulls out of the one-column page. */
export function docText(blocks: Blk[]): string {
  // Lines wrap as they do on the printed page (about 104 characters), the way a PDF parser returns them.
  const wrap = (t: string, width = 104) => {
    const lines: string[] = [];
    let line = "";
    for (const word of t.trim().split(/\s+/)) {
      if (line && line.length + 1 + word.length > width) {
        lines.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
    return lines;
  };
  const out: string[] = [];
  for (const b of blocks) {
    if (b.t === "h") out.push("", b.s.toUpperCase());
    else if (b.t === "row") out.push(b.r ? `${b.l}   ${b.r}` : b.l);
    else if (b.t === "li") {
      const [first, ...rest] = wrap(b.s);
      out.push(`• ${first}`, ...rest);
    } else if (b.t === "sk") out.push(...wrap(`${b.l}: ${b.s}`));
    else out.push(...wrap(b.s));
  }
  return out.join("\n").trim();
}

/*
 * The first draft: a designed two-column template. A parser reads straight
 * across the page, so each sidebar line runs into the main column's line
 * beside it. Skill bars leave only their labels.
 */
export function draftText(s: RoleStory): string {
  const left: string[] = ["CONTACT ME", ...s.contact.slice(0, 4), "", "SKILLS", ...s.skills.img, ""];
  if (s.extra.b.length) left.push("ALSO", ...s.extra.b, "");
  if (s.certs.b) left.push("CERTIFICATES", s.certs.b, "");
  if (s.lic) left.push("LICENSE", s.lic.b, "");
  const wrap = (t: string) => {
    const out: string[] = [];
    let line = "";
    for (const word of t.split(/\s+/)) {
      if (line && line.length + 1 + word.length > 40) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) out.push(line);
    return out;
  };
  const right: string[] = [`${s.nameB ?? s.name} ${s.sym}`, s.head.b.toUpperCase(), "", "ABOUT ME", ...wrap(s.sum.b), "", "EXPERIENCE"];
  for (const e of s.exp) {
    right.push(...wrap(`${e.t.b}, ${e.org} ${e.d.b}`.trim()));
    for (const x of e.k.b) right.push(...wrap(`• ${x}`));
  }
  if (s.rot) right.push("", "CLINICALS", ...wrap(s.rot.b));
  const pj = s.proj.filter((q) => q.t.b);
  if (pj.length) {
    right.push("", "PROJECTS");
    for (const q of pj) {
      right.push(q.t.b);
      for (const x of q.k.b) right.push(...wrap(`• ${x}`));
    }
  }
  right.push("", "EDUCATION");
  for (const e of s.edu) right.push(e.org, `${e.deg.b}, ${e.d.b}`.replace(/, $/, ""));
  const rows = Math.max(left.length, right.length);
  const lines: string[] = [];
  for (let i = 0; i < rows; i++) {
    const l = left[i] ?? "";
    const r = right[i] ?? "";
    lines.push(r ? `${l.padEnd(28)}${r}` : l);
  }
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/* ---------- the recruiter's search ---------- */

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A search term as a regex: whole words; short or all-caps terms match case exactly. */
export function termRe(t: string) {
  const cs = t.length <= 3 || /^[A-Z0-9./-]+$/.test(t);
  return new RegExp(`(^|[^A-Za-z0-9])(${esc(t)})(?![A-Za-z0-9])`, cs ? "g" : "gi");
}

/** For each group, which of its terms the text contains. */
export function runSearch(groups: string[][], text: string) {
  return groups.map((g) => g.map((t) => termRe(t).test(text)));
}

/** Split a string into plain and matched parts, for marking search hits. */
export function splitHits(s: string, terms: string[]): { s: string; hit: boolean }[] {
  const ranges: [number, number][] = [];
  for (const t of terms) {
    const re = termRe(t);
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      const start = m.index + m[1].length;
      ranges.push([start, start + m[2].length]);
      if (re.lastIndex === m.index) re.lastIndex++;
    }
  }
  if (!ranges.length) return [{ s, hit: false }];
  ranges.sort((a, b) => a[0] - b[0]);
  const out: { s: string; hit: boolean }[] = [];
  let at = 0;
  for (const [a, b] of ranges) {
    if (a < at) continue;
    if (a > at) out.push({ s: s.slice(at, a), hit: false });
    out.push({ s: s.slice(a, b), hit: true });
    at = b;
  }
  if (at < s.length) out.push({ s: s.slice(at), hit: false });
  return out;
}
