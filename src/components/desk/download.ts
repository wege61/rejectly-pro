import type { GeneratedCV } from "@/types/cv";
import { INK, contactLine } from "@/lib/pdf/cvLayout";

/*
 * Every PDF the desk hands out. Named for a recruiter: your name first. The company goes only on
 * the letter, so a resume never goes out with the wrong company in its file name. No photo: US
 * resumes go without one, and the desk has no way to add it.
 */
const part = (s?: string | null) => (s || "").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "_");

export async function downloadResume(cv: GeneratedCV) {
  const { generateCVPDF } = await import("@/lib/pdf/cvGenerator");
  const who = part(cv.contact?.name);
  // The same ink as the page; without a colour of its own the PDF would fall back to blue.
  const doc = await generateCVPDF({ ...cv, photoUrl: undefined, themeColor: cv.themeColor || INK });
  doc.save(who ? `${who}_Resume.pdf` : "Resume.pdf");
}

export async function downloadLetter(opts: { paragraphs: string[]; cv?: GeneratedCV | null; date?: string; company?: string | null }) {
  const { generateLetterPDF } = await import("@/lib/pdf/letterPdf");
  const doc = await generateLetterPDF({
    paragraphs: opts.paragraphs,
    name: opts.cv?.contact?.name,
    contact: opts.cv ? contactLine(opts.cv) : undefined,
    date: opts.date,
    color: opts.cv?.themeColor || INK,
  });
  const who = part(opts.cv?.contact?.name);
  const co = part(opts.company).replace(/_/g, "");
  doc.save([who, "Cover_Letter", co].filter(Boolean).join("_") + ".pdf");
}
