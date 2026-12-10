import { jsPDF } from "jspdf";
import { loadFontsToDocument } from "./fontLoader";

/** A cover letter on one A4 page (more if it runs long), in the resume's Roboto. */
export async function generateLetterPDF(opts: { paragraphs: string[]; name?: string; contact?: string; date?: string }): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const font = (await loadFontsToDocument(doc)) ? "Roboto" : "helvetica";
  const M = 25;
  const W = 210 - M * 2;
  const bottom = 297 - M;
  let y = M + 4;

  if (opts.name) {
    doc.setFont(font, "bold").setFontSize(16).setTextColor(17, 17, 17);
    doc.text(opts.name, M, y);
    y += 6;
  }
  if (opts.contact) {
    doc.setFont(font, "normal").setFontSize(9).setTextColor(85, 85, 85);
    doc.splitTextToSize(opts.contact, W).forEach((l: string) => {
      doc.text(l, M, y);
      y += 4.4;
    });
  }
  if (opts.name || opts.contact) y += 6;
  if (opts.date) {
    doc.setFont(font, "normal").setFontSize(10.5).setTextColor(85, 85, 85);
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
        y = M + 4;
      }
      doc.text(l, M, y);
      y += LH;
    }
    y += 4;
  }
  return doc;
}
