import type { GeneratedCV } from "@/types/cv";
import type { RoleStory } from "./types";
import { dataAnalyst, softwareEngineer, nurse, marketing } from "./researched";
import { productManager, uxDesigner, projectManager, salesRepresentative, teacher, humanResources, businessAnalyst, accountant } from "./more";

/* One story per /resume/[role] slug. */
export const STORIES: Record<string, RoleStory> = {
  "software-engineer": softwareEngineer,
  "data-analyst": dataAnalyst,
  "product-manager": productManager,
  "ux-designer": uxDesigner,
  "marketing-manager": marketing,
  "project-manager": projectManager,
  "sales-representative": salesRepresentative,
  nurse,
  accountant,
  teacher,
  "human-resources": humanResources,
  "business-analyst": businessAnalyst,
};

export type { RoleStory } from "./types";

const split = (d: string) => {
  const [start, end] = d.split(/\s+–\s+/);
  return end ? { startDate: start, endDate: end } : { startDate: start, endDate: start };
};

/** Split "SQL, Python (pandas, NumPy), R" into items, keeping parentheses whole. */
function items(list: string) {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of list) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The finished resume, as the builder stores it: "Start from Maya's resume" opens this. */
export function storyCV(s: RoleStory): GeneratedCV {
  const c = s.contact;
  const email = c.find((x) => x.includes("@")) ?? "";
  const phone = c.find((x) => /\(\d{3}\)/.test(x)) ?? "";
  const linkedin = c.find((x) => x.includes("linkedin.com")) ?? "";
  const portfolio = c.find((x) => x !== c[0] && x !== email && x !== phone && x !== linkedin && /\.\w/.test(x)) ?? "";
  const experience = s.exp.map((e) => ({ title: e.t.a, company: e.org, location: e.loc, ...split(e.d.a), bullets: e.k.a }));
  if (s.rot) {
    const [unit, site, hrs, what] = s.rot.a[0];
    experience.push({ title: `${unit} (${hrs})`, company: site, location: s.edu[0]?.loc ?? "", ...split(s.edu[0]?.d.a ?? ""), bullets: what ? [what] : [] });
  }
  const certs = [
    ...(s.lic?.a.map(([name, date]) => ({ name, date })) ?? []),
    ...(s.certs.a ? s.certs.a.split(/\s+–\s+(?=[A-Z])/).map((name) => ({ name })) : []),
  ];
  return {
    contact: { name: s.name, email, phone, location: c[0], linkedin, portfolio },
    summary: s.sum.a,
    experience,
    education: s.edu.map((e) => ({
      degree: e.deg.a,
      institution: e.org,
      location: e.loc,
      graduationDate: e.d.a,
      details: [e.x.a, s.rot ? `Clinical rotations: ${s.rot.a.map((r) => `${r[0]} (${r[2]})`).join(", ")}` : ""].filter(Boolean).join(" ") || null,
    })),
    projects: s.proj.map((q) => {
      const [name, ...rest] = q.t.a.split(/\s+–\s+/);
      return { name, role: rest.join(" – ") || undefined, ...split(q.d.a), bullets: q.k.a };
    }),
    skills: { technical: s.skills.a.flatMap(([, x]) => items(x)), soft: [] },
    certifications: certs,
    isEntryLevel: true,
    themeColor: "#1E2024",
    photoUrl: "",
    language: "en",
  };
}
