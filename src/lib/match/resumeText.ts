/** Title suffix of a document made from a fixed resume so it can be matched. The desk skips these. */
export const FIXED_SUFFIX = " (fixed)";

import type { GeneratedCV } from "@/types/cv";
import { contactLine, cvBlocks } from "@/lib/pdf/cvLayout";

/** A resume as plain lines, one per paragraph, entry or bullet, so a line can be quoted whole. */
export function resumeText(cv: GeneratedCV): string {
  const out: string[] = [];
  if (cv.contact?.name) out.push(cv.contact.name);
  const contact = contactLine(cv);
  if (contact) out.push(contact);
  for (const b of cvBlocks(cv)) {
    if (b.kind === "heading") out.push("", b.text.toUpperCase());
    else if (b.kind === "paragraph" || b.kind === "sub" || b.kind === "details") out.push(b.text);
    else if (b.kind === "row") out.push(b.right ? `${b.left} · ${b.right}` : b.left);
    else if (b.kind === "bullets") b.items.forEach((t) => t.trim() && out.push(`• ${t.trim()}`));
  }
  return out.join("\n").trim();
}
