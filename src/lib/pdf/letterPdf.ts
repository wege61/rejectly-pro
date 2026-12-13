import { jsPDF } from "jspdf";
import { loadFontsToDocument } from "./fontLoader";
import { INK, PDF_COLORS, PDF_FONTS, PDF_MARGIN } from "./cvLayout";

/*
 * A cover letter on the resume's letterhead: the same name, size, colour, contact line and rule,
 * in the same place, so the two pages read as one set. One A4 page, more if it runs long. Real
 * text, no logo of ours.
 */
export async function generateLetterPDF(opts: { paragraphs: string[]; name?: string; contact?: string; date?: string; color?: string }): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const font = (await loadFontsToDocument(doc)) ? "Roboto" : "helvetica";
  const M = PDF_MARGIN.x;
  const W = 210 - M * 2;
  const bottom = 297 - PDF_MARGIN.y - 6;
  const color = opts.color || INK;
  let y = PDF_MARGIN.y;

  // The letterhead, exactly as the resume draws it.
  if (opts.name) {
    y += 8;
    doc.setFont(font, "bold").setFontSize(PDF_FONTS.name).setTextColor(color);
    doc.text(opts.name, M, y);
    y += 7;
  }
  if (opts.contact) {
    doc.setFont(font, "normal").setFontSize(PDF_FONTS.date).setTextColor(PDF_COLORS.contact);
    doc.splitTextToSize(opts.contact, W).forEach((l: string) => {
      doc.text(l, M, y);
      y += 5;
    });
  }
  if (opts.name || opts.contact) {
    y += 3;
    doc.setDrawColor(color).setLineWidth(0.5).line(M, y, 210 - M, y);
    y += 14;
  }

  if (opts.date) {
    doc.setFont(font, "normal").setFontSize(10.5).setTextColor(PDF_COLORS.contact);
    doc.text(opts.date, M, y);
    y += 11;
  }

  doc.setFont(font, "normal").setFontSize(10.5).setTextColor(34, 34, 34);
  const LH = 5.8;
  for (const p of opts.paragraphs) {
    const lines: string[] = doc.splitTextToSize(p, W);
    for (const l of lines) {
      if (y > bottom) {
        doc.addPage();
        y = PDF_MARGIN.y + 4;
      }
      doc.text(l, M, y);
      y += LH;
    }
    y += 4;
  }
  const who = (opts.name || "").trim();
  doc.setProperties({ title: who ? `${who} · Cover Letter` : "Cover Letter", author: who, subject: "Cover Letter", creator: who });
  return doc;
}
