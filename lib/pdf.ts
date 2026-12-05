/**
 * PDF / DOCX helpers used by the signing action.
 *
 * DOCX is converted to a plain-text PDF via `mammoth` + `pdf-lib` for the MVP
 * (structure is simplified). PDFs are loaded directly with `pdf-lib`.
 */
import { PDFDocument, StandardFonts, type PDFFont } from "pdf-lib";
import mammoth from "mammoth";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 50;
const FONT_SIZE = 11;
const LINE_HEIGHT = 16;

/** Word-wrap `text` into lines that fit within `maxWidth` at `size`. */
export function wrapText(
  text: string,
  maxWidth: number,
  font: PDFFont,
  size: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      // Handle a single word wider than the page by hard-splitting it.
      current = word;
      while (font.widthOfTextAtSize(current, size) > maxWidth && current.length > 1) {
        let cut = current.length;
        while (
          cut > 1 &&
          font.widthOfTextAtSize(current.slice(0, cut), size) > maxWidth
        ) {
          cut -= 1;
        }
        lines.push(current.slice(0, cut));
        current = current.slice(cut);
      }
    }
  }
  if (current) lines.push(current);
  // Preserve blank lines so paragraphs stay separated.
  return lines;
}

/** Convert a DOCX ArrayBuffer into a PDF with wrapped text across A4 pages. */
export async function docxToPdfDoc(arrayBuffer: ArrayBuffer): Promise<PDFDocument> {
  const { value: text } = await mammoth.extractRawText({ buffer: Buffer.from(arrayBuffer) });
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const lines = wrapText(text.trim() || "(dokumen kosong)", A4_WIDTH - MARGIN * 2, font, FONT_SIZE);

  const linesPerPage = Math.floor((A4_HEIGHT - MARGIN * 2) / LINE_HEIGHT);
  const numPages = Math.max(1, Math.ceil(lines.length / linesPerPage));

  for (let p = 0; p < numPages; p++) {
    const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
    let y = A4_HEIGHT - MARGIN;
    for (let i = p * linesPerPage; i < Math.min((p + 1) * linesPerPage, lines.length); i++) {
      page.drawText(lines[i] || " ", { x: MARGIN, y, size: FONT_SIZE, font });
      y -= LINE_HEIGHT;
    }
  }
  return doc;
}

/** Load a PDF, tolerating encrypted-but-decryptable files. */
export async function loadPdf(buffer: Uint8Array): Promise<PDFDocument> {
  return PDFDocument.load(buffer, { ignoreEncryption: true });
}
