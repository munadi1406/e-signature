/**
 * Drives the real signDocument server action (the same function the wizard's
 * submit button invokes) with an in-memory FormData, then exercises the
 * resulting links against the running server.
 *
 *   npx tsx scripts/test-sign.ts          # PDF, no signature image
 *   npx tsx scripts/test-sign.ts docx     # DOCX -> PDF path
 *
 * The created record stays in data/ so it can be revoked/verified manually;
 * clean up with scripts/smoke-test.ts cleanup <documentId>.
 */
import { createHash } from "node:crypto";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { signDocument } from "../app/actions/sign-document";

const PORT = process.env.PORT || "3010";
const base = `http://localhost:${PORT}`;

async function makePdfBytes(): Promise<Uint8Array> {
  const src = await PDFDocument.create();
  const page = src.addPage([595.28, 841.89]);
  const font = await src.embedFont(StandardFonts.Helvetica);
  page.drawText("Surat Pengantar Proyek QR Sign", { x: 50, y: 700, size: 16, font });
  page.drawText("Halaman isi surat untuk uji alur penandatanganan nyata.", {
    x: 50,
    y: 680,
    size: 11,
    font,
  });
  return src.save();
}

/**
 * Build a genuine minimal .docx (a zip with STORED entries) so the
 * mammoth extraction path is exercised for real.
 */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function makeZip(files: Array<{ name: string; data: string }>): Uint8Array {
  const enc = new TextEncoder();
  const chunks: number[] = [];
  const central: number[] = [];
  let offset = 0;
  for (const f of files) {
    const data = enc.encode(f.data);
    const name = enc.encode(f.name);
    const crc = crc32(data);

    // Local file header (30 bytes): PK\x03\x04, stored method.
    const lfh = new DataView(new ArrayBuffer(30));
    lfh.setUint32(0, 0x04034b50, true);
    lfh.setUint16(4, 20, true);
    lfh.setUint32(14, crc, true);
    lfh.setUint32(18, data.length, true);
    lfh.setUint32(22, data.length, true);
    lfh.setUint16(26, name.length, true);
    chunks.push(...new Uint8Array(lfh.buffer), ...name, ...data);

    // Central directory header (46 bytes).
    const cdh = new DataView(new ArrayBuffer(46));
    cdh.setUint32(0, 0x02014b50, true);
    cdh.setUint16(4, 20, true);
    cdh.setUint16(6, 20, true);
    cdh.setUint32(16, crc, true);
    cdh.setUint32(20, data.length, true);
    cdh.setUint32(24, data.length, true);
    cdh.setUint16(28, name.length, true);
    cdh.setUint32(42, offset, true);
    central.push(...new Uint8Array(cdh.buffer), ...name);

    offset += 30 + name.length + data.length;
  }
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, files.length, true);
  eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, central.length, true);
  eocd.setUint32(16, offset, true);
  return new Uint8Array([...chunks, ...central, ...new Uint8Array(eocd.buffer)]);
}

async function makeDocxBytes(): Promise<Uint8Array> {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>
<w:p><w:r><w:t>Surat Pengantar Proyek QR Sign</w:t></w:r></w:p>
<w:p><w:r><w:t>Paragraf kedua: dokumen uji DOCX untuk memverifikasi alur konversi mammoth ke PDF, penempatan QR code di halaman terakhir, dan verifikasi publik tanpa login.</w:t></w:r></w:p>
</w:body>
</w:document>`;
  return makeZip([
    { name: "[Content_Types].xml", data: contentTypes },
    { name: "_rels/.rels", data: rels },
    { name: "word/document.xml", data: document },
  ]);
}

function makeForm(bytes: Uint8Array, name: string, type: string) {
  const fd = new FormData();
  fd.append("file", new File([bytes as BlobPart], name, { type }));
  fd.append("signerName", "Budi Santoso");
  fd.append("signerPosition", "Kepala Bagian IT");
  fd.append("letterDate", "2026-12-05");
  fd.append("signingPurpose", "Uji end-to-end aksi penandatanganan server");
  return fd;
}

/** Minimal valid 1x1 transparent PNG (base64) as the signature image. */
function sigPngBytes(): Uint8Array<ArrayBuffer> {
  const bin = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChOGA9cjKtgAAAABJRU5ErkJggg==",
    "base64"
  );
  return new Uint8Array(bin.buffer as ArrayBuffer, bin.byteOffset, bin.byteLength);
}

async function main() {
  const kind = process.argv[2] ?? "pdf";

  let bytes: Uint8Array;
  let fileName: string;
  let mimeType: string;
  if (kind === "docx") {
    bytes = await makeDocxBytes();
    fileName = "surat-ujicoba.docx";
    mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else {
    bytes = await makePdfBytes();
    fileName = "surat-pengantar.pdf";
    mimeType = "application/pdf";
  }

  const fd = makeForm(bytes, fileName, mimeType);
  if (kind === "sig") {
    fd.append("signatureFile", new File([sigPngBytes()], "tanda-tangan.png", { type: "image/png" }));
  }

  if (kind === "pdf") {
    // Validation checks first.
    const missingName = makeForm(bytes, fileName, mimeType);
    missingName.delete("signerName");
    const r0 = await signDocument(missingName);
    console.log(
      "1) validation (no signerName) ->",
      !r0.success ? `OK ("${r0.error}")` : "FAIL: should reject"
    );

    const badType = new FormData();
    badType.append("file", new File([new Uint8Array(1)], "notes.txt", { type: "text/plain" }));
    badType.append("signerName", "Budi Santoso");
    badType.append("letterDate", "2026-12-05");
    badType.append("signingPurpose", "uji format tidak didukung");
    const r1 = await signDocument(badType);
    console.log(
      "2) validation (txt) ->",
      !r1.success ? `OK ("${r1.error}")` : "FAIL: should reject"
    );
  }

  const res = await signDocument(fd);
  if (!res.success || !res.documentId) {
    console.log("3) sign -> FAIL:", res.error);
    process.exit(1);
  }
  console.log(
    "3) sign -> OK",
    JSON.stringify({
      documentId: res.documentId,
      documentNumber: res.documentNumber,
      downloadUrl: res.downloadUrl,
      verifyUrl: res.verifyUrl,
    })
  );

  // Verify API reflects the new record.
  const api = await fetch(`${base}/api/verify/${res.documentId}`).then((r) =>
    r.json() as Promise<{
      status: string;
      document: { documentNumber: string; originalHash: string; hasSignatureImage?: boolean };
    }>
  );
  const hashMatches =
    api.document.originalHash === createHash("sha256").update(bytes).digest("hex");
  const sigOk = kind !== "sig" || api.document.hasSignatureImage === true;
  console.log(
    "4) /api/verify ->",
    api.status === "VALID" && hashMatches && sigOk
      ? `OK (VALID + original hash matches${kind === "sig" ? " + hasSignatureImage" : ""})`
      : `FAIL: ${api.status} hash=${hashMatches} sig=${api.document.hasSignatureImage}`
  );

  // Download the signed PDF produced by the action.
  const dl = await fetch(`${base}${res.downloadUrl}`);
  const signed = Buffer.from(await dl.arrayBuffer());
  const magic = signed.subarray(0, 5).toString();
  const sizeOk = signed.length > 1000;
  console.log(
    "5) download signed PDF ->",
    dl.status === 200 && magic === "%PDF-" && sizeOk ? `OK (${signed.length} bytes, %PDF)` : `FAIL status=${dl.status} magic=${magic}`
  );

  // Verify page (PPR static shell + streamed content — full body read via fetch).
  const html = await fetch(`${base}/verify/${res.documentId}`).then((r) => r.text());
  console.log(
    "6) /verify page ->",
    html.includes(res.documentNumber!) ? "OK (shows document number)" : "FAIL"
  );

  // Manage link with the real token embedded by the action.
  const mhtml = await fetch(res.manageUrl!).then((r) => r.text());
  console.log(
    "7) /manage with issued token ->",
    mhtml.includes("Kelola Dokumen") ? "OK" : "FAIL"
  );

  console.log("\nDocument id for manual revoke test: " + res.documentId);
  console.log("Token: " + new URL(res.manageUrl!).searchParams.get("token"));
}

main().catch((err) => {
  console.error("test-sign failed:", err);
  process.exit(1);
});
