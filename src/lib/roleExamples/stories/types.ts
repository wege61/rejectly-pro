/*
 * One /resume/[role] story: a fictional new grad's one-page resume, fixed in
 * three passes. Every field has the first draft (b) and the finished version (a).
 *  - pass 1, readable: the same words, one column, contact details in the page
 *  - pass 2, searchable: the words a recruiter searches for (headline, titles,
 *    dates, degree, skills, licenses and certifications)
 *  - pass 3, worth reading: what a person wants to read (summary, bullets)
 * The last step shows the application questions that can reject an application
 * whatever the resume says. Scores are computed from the page text by the real
 * scorer (score.ts); nothing here states one.
 */

export interface V<T = string> {
  b: T;
  a: T;
}

export interface StoryEntry {
  t: V;
  org: string;
  loc: string;
  d: V;
  k: V<string[]>;
}

export interface StoryProject {
  t: V;
  d: V;
  k: V<string[]>;
}

export interface RoleStory {
  /** The role as it reads in "A first resume for a ___", and in the role menu. */
  role: string;
  /** "for a", "for an" or "in". */
  prep: string;
  name: string;
  /** The name as the first draft had it, when it differs ("Omar Haddad, CPA"). */
  nameB?: string;
  /** The decorative symbol after the name on the first draft. */
  sym: string;
  head: V;
  contact: string[];
  sum: V;
  /** Licenses and certifications that lead the page (nurses, teachers): name, then status or date. */
  lic?: { b: string; a: [string, string][] };
  exp: StoryEntry[];
  /** Clinical rotations: unit, site, hours, and what was done on the main one. */
  rot?: { b: string; a: [string, string, string, string][] };
  proj: StoryProject[];
  edu: { deg: V; org: string; loc: string; d: V; x: V }[];
  /** img: the skill bars on the draft (only the labels survive as text). */
  skills: { img: string[]; b: string; a: [string, string][] };
  certs: V;
  /** Lines on the draft with nothing under them; gone after pass 3. */
  extra: V<string[]>;
  /** A boolean search of the kind recruiters run on stored applicants: groups are ANDed, terms in a group ORed. */
  search: { who: string; g: string[][] };
  /** A sourced line under the search, when there is one. */
  stat?: string;
  /** Application questions: the question, then its answer options. */
  knock: [string, string][];
  /** One line about the person under the headline. */
  lede: string;
}
