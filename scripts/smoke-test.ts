/**
 * Smoke test: seeds a document record through the same pipeline the sign
 * action uses (pdf-lib + qrcode + lib/store), then prints the ids/links so
 * the running app can be exercised end to end.
 *
 * Usage:
 *   npx tsx scripts/smoke-test.ts seed    # create a test document
 *   npx tsx scripts/smoke-test.ts cleanup  # remove the test document
 */
import { createHash, randomBytes } from "node:crypto";
import QRCode from "qrcode";
import { v4 as uuidv4 } from "uuid";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { saveRecord, writeFile } from "../lib/store";
import type { DocumentRecord } from "../lib/types";

const PORT = process.env.PORT || "3010";
const base = `http://localhost:${PORT}`;

async function seed() {
  const documentId = uuidv4();
  const now = new Date();
  const signedAt = now.toISOString();
  const documentNumber = `QR-TEST-${now.getTime()}`;

  // Build a source document the way the action would for a PDF upload.
  const src = await PDFDocument.create();
  const page = src.addPage([595.28, 841.89]);
  const font = await src.embedFont(StandardFonts.Helvetica);
  page.drawText("Laporan Kegiatan Proyek QR Sign", { x: 50, y: 700, size: 16, font });
  page.drawText("Halaman isi dokumen contoh untuk uji alur penandatanganan.", {
    x: 50,
    y: 680,
    size: 11,
    font,
  });
  const originalBytes = await src.save();
  const originalHash = createHash("sha256").update(originalBytes).digest("hex");

  // Sign it: QR code pointing at the verify page of the running app.
  const pdfDoc = await PDFDocument.load(originalBytes);
  const verifyUrl = `${base}/verify/${documentId}`;
  const qrPng = await QRCode.toBuffer(verifyUrl, {
    width: 200,
    margin: 1,
    errorCorrectionLevel: "M",
  });
  const qrImage = await pdfDoc.embedPng(new Uint8Array(qrPng));
  const lastPage = pdfDoc.getPages().at(-1)!;
  const { width: pageW } = lastPage.getSize();
  const qrSize = 80;
  const qrX = pageW - 40 - qrSize;
  const qrY = 70;
  lastPage.drawImage(qrImage, { x: qrX, y: qrY, width: qrSize, height: qrSize });
  const pdfFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  lastPage.drawText("Digitally signed by Petugas Uji", {
    x: qrX - 200,
    y: qrY + 44,
    size: 10,
    font: pdfFont,
    color: rgb(0, 0, 0),
  });
  const signedBytes = await pdfDoc.save();
  const signedHash = createHash("sha256").update(signedBytes).digest("hex");

  const manageToken = randomBytes(32).toString("hex");
  const manageTokenHash = createHash("sha256").update(manageToken).digest("hex");
  const manageUrl = `${base}/manage/${documentId}?token=${manageToken}`;

  await writeFile(documentId, "original", originalBytes);
  await writeFile(documentId, "signed.pdf", signedBytes);

  const record: DocumentRecord = {
    id: documentId,
    documentNumber,
    originalFilename: "laporan-uji.pdf",
    fileType: "application/pdf",
    signerName: "Petugas Uji",
    signerPosition: undefined,
    letterDate: "2026-12-05",
    signedAt,
    signingPurpose: "Uji alur sistem tanda tangan elektronik QR Sign",
    hasSignatureImage: false,
    verifyUrl,
    manageUrl,
    manageTokenHash,
    originalHash,
    signedHash,
    status: "SIGNED",
    createdAt: signedAt,
    updatedAt: signedAt,
  };
  await saveRecord(record);

  console.log(JSON.stringify({ documentId, documentNumber, manageToken, base }, null, 2));
}

async function cleanup(documentId: string) {
  if (!documentId) {
    console.error("cleanup requires a document id");
    process.exit(1);
  }
  const { promises: fs } = await import("node:fs");
  const path = await import("node:path");
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.join(process.cwd(), "data");
  const dbFile = path.join(dataDir, "documents.json");

  let raw: string | null = null;
  try {
    raw = await fs.readFile(dbFile, "utf8");
  } catch {
    raw = null;
  }
  const list = raw ? JSON.parse(raw) : [];
  const next = list.filter((r: { id: string }) => r.id !== documentId);
  await fs.writeFile(dbFile, JSON.stringify(next, null, 2));

  try {
    await fs.rm(path.join(dataDir, "files", documentId), {
      recursive: true,
      force: true,
    });
  } catch {
    /* ignore */
  }
  console.log("cleaned", documentId);
}

const cmd = process.argv[2];
if (cmd === "seed") {
  seed();
} else if (cmd === "cleanup") {
  cleanup(process.argv[3] ?? "");
} else {
  console.error("usage: seed | cleanup <documentId>");
  process.exit(1);
}
