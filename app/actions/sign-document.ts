"use server";

import { v4 as uuidv4 } from "uuid";
import QRCode from "qrcode";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFImage } from "pdf-lib";
import crypto from "crypto";
import { docxToPdfDoc, loadPdf } from "@/lib/pdf";
import { saveRecord, writeFile } from "@/lib/store";
import type { DocumentRecord } from "@/lib/types";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_SIG_BYTES = 1 * 1024 * 1024;

function isPdfMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 && // P
    bytes[1] === 0x4b && // K
    bytes[2] === 0x03 &&
    bytes[3] === 0x04
  );
}

function isPngMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function isJpegMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  );
}

export interface SignResult {
  success: boolean;
  error?: string;
  documentId?: string;
  documentNumber?: string;
  downloadUrl?: string;
  signedPdfBase64?: string;
  verifyUrl?: string;
  manageUrl?: string;
  signedAt?: string;
}

/**
 * Public, no-login document signing.
 *
 * Reads the uploaded document + signer data, embeds a signature image (or a
 * generated text block) and a QR code pointing at the public verification
 * page, computes SHA-256 integrity hashes, persists everything locally and
 * returns the download / verify / one-time manage links.
 */
export async function signDocument(formData: FormData): Promise<SignResult> {
  const file = formData.get("file") as File | null;
  const signatureFile = formData.get("signatureFile") as File | null;
  const signerName = (formData.get("signerName") as string | null)?.trim();
  const signerPosition = (formData.get("signerPosition") as string | null)?.trim();
  const letterDate = formData.get("letterDate") as string | null;
  const signingPurpose = (formData.get("signingPurpose") as string | null)?.trim();

  if (!file || file.size === 0) {
    return { success: false, error: "File dokumen wajib diunggah." };
  }
  if (!signerName || signerName.length < 2) {
    return { success: false, error: "Nama penandatangan minimal 2 karakter." };
  }
  if (!letterDate) {
    return { success: false, error: "Tanggal surat wajib diisi." };
  }
  if (!signingPurpose || signingPurpose.length < 5) {
    return { success: false, error: "Tujuan penandatanganan minimal 5 karakter." };
  }
  if (file.size > 20 * 1024 * 1024) {
    return { success: false, error: "Ukuran file maksimal 20 MB." };
  }
  if (signatureFile && signatureFile.size > MAX_SIG_BYTES) {
    return { success: false, error: "Ukuran gambar tanda tangan maksimal 1 MB." };
  }

  const documentId = uuidv4();
  const now = new Date();
  const signedAt = now.toISOString();
  const documentNumber = `QR-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}-${crypto.randomInt(0, 10000)
    .toString()
    .padStart(4, "0")}`;

  try {
    const originalBytes = new Uint8Array(await file.arrayBuffer());
    const originalHash = crypto.createHash("sha256").update(originalBytes).digest("hex");

    let pdfDoc: PDFDocument;
    const isDocx =
      file.type === DOCX_MIME || file.name.toLowerCase().endsWith(".docx");
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (isDocx) {
      if (!isZipMagic(originalBytes)) {
        return { success: false, error: "File DOCX tidak valid atau rusak." };
      }
      const arrayBuffer = originalBytes.buffer.slice(
        originalBytes.byteOffset,
        originalBytes.byteOffset + originalBytes.byteLength
      ) as ArrayBuffer;
      pdfDoc = await docxToPdfDoc(arrayBuffer);
    } else if (isPdf) {
      if (!isPdfMagic(originalBytes)) {
        return { success: false, error: "File PDF tidak valid atau rusak." };
      }
      pdfDoc = await loadPdf(originalBytes);
    } else {
      return {
        success: false,
        error: "Format tidak didukung. Gunakan PDF atau DOCX.",
      };
    }

    // Optional signature image (validated via magic bytes).
    let signature: PDFImage | null = null;
    if (signatureFile && signatureFile.size > 0) {
      const sigBytes = new Uint8Array(await signatureFile.arrayBuffer());
      if (isPngMagic(sigBytes)) {
        signature = await pdfDoc.embedPng(sigBytes);
      } else if (isJpegMagic(sigBytes)) {
        signature = await pdfDoc.embedJpg(sigBytes);
      } else {
        return {
          success: false,
          error: "Gambar tanda tangan harus berupa file PNG atau JPG yang valid.",
        };
      }
    }

    // QR code → transparent PNG buffer with optional custom color & high ECC for center initials.
    const rawQrColor = (formData.get("qrColor") as string | null)?.trim() || "#000000";
    const qrColor = /^#[0-9a-fA-F]{6}$/.test(rawQrColor) ? rawQrColor : "#000000";
    const showInitials = formData.get("showInitials") === "true";
    const rawInitials = (formData.get("qrInitials") as string | null)?.trim().toUpperCase();
    const nameParts = signerName.split(/\s+/).filter(Boolean);
    const derivedInitials =
      nameParts.length <= 1
        ? (nameParts[0] || "QR").slice(0, 2).toUpperCase()
        : (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
    const initials = (rawInitials || derivedInitials).slice(0, 3);

    const qrRgb = rgb(
      parseInt(qrColor.slice(1, 3), 16) / 255,
      parseInt(qrColor.slice(3, 5), 16) / 255,
      parseInt(qrColor.slice(5, 7), 16) / 255
    );

    const base =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
    const verifyUrl = `${base}/verify/${documentId}`;
    const qrPng = await QRCode.toBuffer(verifyUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: showInitials ? "H" : "M",
      color: { dark: qrColor, light: "#00000000" },
    });
    const qrImage = await pdfDoc.embedPng(new Uint8Array(qrPng));

    // Parse optional placement from interactive canvas.
    const stampMode =
      formData.get("stampMode") === "qr_only" ? "qr_only" : "qr_with_details";
    const pages = pdfDoc.getPages();
    const rawPageIndex = Number(formData.get("pageIndex"));
    const targetPage =
      Number.isInteger(rawPageIndex) &&
      rawPageIndex >= 0 &&
      rawPageIndex < pages.length
        ? pages[rawPageIndex]
        : pages.at(-1)!;

    const { width: pageW, height: pageH } = targetPage.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const clampNum = (v: number, min: number, max: number) =>
      Math.min(Math.max(v, min), max);

    const rawX = Number(formData.get("xRatio"));
    const rawY = Number(formData.get("yRatio"));
    const rawW = Number(formData.get("wRatio"));
    const rawH = Number(formData.get("hRatio"));
    const hasCustomPlacement =
      formData.has("xRatio") &&
      formData.has("yRatio") &&
      formData.has("wRatio") &&
      formData.has("hRatio") &&
      [rawX, rawY, rawW, rawH].every((n) => Number.isFinite(n));

    const margin = 40;
    let boxX: number;
    let boxY: number;
    let boxW: number;
    let boxH: number;

    if (hasCustomPlacement) {
      const wRatio = clampNum(rawW, 0.05, 1);
      const hRatio = clampNum(rawH, 0.03, 1);
      const xRatio = clampNum(rawX, 0, Math.max(0, 1 - wRatio));
      const yRatio = clampNum(rawY, 0, Math.max(0, 1 - hRatio));
      boxW = wRatio * pageW;
      boxH = hRatio * pageH;
      boxX = xRatio * pageW;
      boxY = pageH - (yRatio + hRatio) * pageH;
    } else if (stampMode === "qr_only") {
      boxW = 80;
      boxH = 80;
      boxX = pageW - margin - boxW;
      boxY = 70;
    } else {
      boxW = 265;
      boxH = 88;
      boxX = pageW - margin - boxW;
      boxY = 66;
    }

    const drawCenterInitials = (cx: number, cy: number, qrSize: number) => {
      if (!showInitials) return;
      const radius = qrSize * 0.145;
      targetPage.drawCircle({
        x: cx,
        y: cy,
        size: radius,
        color: rgb(1, 1, 1),
        borderColor: qrRgb,
        borderWidth: Math.max(0.8, qrSize * 0.015),
      });
      const initSize = clampNum(
        radius * (initials.length >= 3 ? 0.85 : 1.05),
        5.5,
        14
      );
      const textW = fontBold.widthOfTextAtSize(initials, initSize);
      targetPage.drawText(initials, {
        x: cx - textW / 2,
        y: cy - initSize * 0.35,
        size: initSize,
        font: fontBold,
        color: qrRgb,
      });
    };

    if (stampMode === "qr_only") {
      const qrSize = Math.min(boxW, boxH);
      const drawX = boxX + (boxW - qrSize) / 2;
      const drawY = boxY + (boxH - qrSize) / 2;
      targetPage.drawImage(qrImage, {
        x: drawX,
        y: drawY,
        width: qrSize,
        height: qrSize,
      });
      drawCenterInitials(drawX + qrSize / 2, drawY + qrSize / 2, qrSize);
    } else {
      const pad = Math.max(3, boxH * 0.05);
      const qrSize = Math.min(boxH - pad * 2, boxW * 0.36);
      const qrX = boxX + boxW - qrSize - pad;
      const qrY = boxY + (boxH - qrSize) / 2;

      targetPage.drawImage(qrImage, {
        x: qrX,
        y: qrY,
        width: qrSize,
        height: qrSize,
      });
      drawCenterInitials(qrX + qrSize / 2, qrY + qrSize / 2, qrSize);

      const detailX = boxX + pad;
      const detailW = Math.max(40, qrX - detailX - pad * 1.5);

      if (signature) {
        const sigBoxH = boxH * 0.56;
        const ratio = signature.width / signature.height;
        let imgW = detailW;
        let imgH = detailW / ratio;
        if (imgH > sigBoxH) {
          imgH = sigBoxH;
          imgW = sigBoxH * ratio;
        }
        const lineY = boxY + boxH * 0.34;
        targetPage.drawImage(signature, {
          x: detailX,
          y: lineY + 3,
          width: imgW,
          height: imgH,
        });
        targetPage.drawLine({
          start: { x: detailX, y: lineY },
          end: { x: detailX + detailW, y: lineY },
          thickness: 0.5,
          color: rgb(0.2, 0.2, 0.2),
        });
        const wrapLines = (
          text: string,
          f: PDFFont,
          size: number,
          maxWidth: number,
          maxLines: number
        ): string[] => {
          const words = text.trim().split(/\s+/).filter(Boolean);
          if (words.length === 0) return [];
          const lines: string[] = [];
          let current = words[0];

          for (let i = 1; i < words.length; i++) {
            const candidate = `${current} ${words[i]}`;
            if (f.widthOfTextAtSize(candidate, size) <= maxWidth) {
              current = candidate;
            } else {
              lines.push(current);
              current = words[i];
              if (lines.length === maxLines - 1) break;
            }
          }
          if (lines.length < maxLines) {
            // Append remaining words if we broke early, truncating with ellipsis if needed.
            const consumed = lines.join(" ").split(/\s+/).filter(Boolean).length;
            const remaining = words.slice(consumed).join(" ");
            let last = remaining || current;
            if (f.widthOfTextAtSize(last, size) > maxWidth) {
              while (last.length > 1 && f.widthOfTextAtSize(`${last}...`, size) > maxWidth) {
                last = last.slice(0, -1);
              }
              last = `${last}...`;
            }
            lines.push(last);
          }
          return lines;
        };

        const nameSize = clampNum(boxH * 0.12, 6.5, 10.5);
        const posSize = clampNum(boxH * 0.095, 5.5, 8.5);
        const nameLines = wrapLines(signerName, fontBold, nameSize, detailW, 2);
        const posLines = signerPosition
          ? wrapLines(signerPosition, font, posSize, detailW, 1)
          : [];

        let cursorY = lineY - nameSize - 2;
        for (const line of nameLines) {
          targetPage.drawText(line, {
            x: detailX,
            y: cursorY,
            size: nameSize,
            font: fontBold,
            color: rgb(0, 0, 0),
          });
          cursorY -= nameSize + 2;
        }
        for (const line of posLines) {
          targetPage.drawText(line, {
            x: detailX,
            y: cursorY,
            size: posSize,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
          cursorY -= posSize + 2;
        }
      } else {
        const wrapLines = (
          text: string,
          f: PDFFont,
          size: number,
          maxWidth: number,
          maxLines: number
        ): string[] => {
          const words = text.trim().split(/\s+/).filter(Boolean);
          if (words.length === 0) return [];
          const lines: string[] = [];
          let current = words[0];

          for (let i = 1; i < words.length; i++) {
            const candidate = `${current} ${words[i]}`;
            if (f.widthOfTextAtSize(candidate, size) <= maxWidth) {
              current = candidate;
            } else {
              lines.push(current);
              current = words[i];
              if (lines.length === maxLines - 1) break;
            }
          }
          if (lines.length < maxLines) {
            const consumed = lines.join(" ").split(/\s+/).filter(Boolean).length;
            const remaining = words.slice(consumed).join(" ");
            let last = remaining || current;
            if (f.widthOfTextAtSize(last, size) > maxWidth) {
              while (last.length > 1 && f.widthOfTextAtSize(`${last}...`, size) > maxWidth) {
                last = last.slice(0, -1);
              }
              last = `${last}...`;
            }
            lines.push(last);
          }
          return lines;
        };

        const titleSize = clampNum(boxH * 0.125, 6.5, 10);
        const subSize = clampNum(boxH * 0.10, 5.5, 8.5);
        const timeText = new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Makassar",
          dateStyle: "medium",
          timeStyle: "short",
        }).format(now);

        const titleLines = wrapLines(`Digitally signed by ${signerName}`, fontBold, titleSize, detailW, 2);
        const subLines = wrapLines(
          signerPosition ? `Jabatan: ${signerPosition}` : "Tanda tangan elektronik QR Sign",
          font,
          subSize,
          detailW,
          2
        );
        const timeLines = wrapLines(timeText, font, subSize, detailW, 1);

        const titleLineH = titleSize + 2.5;
        const subLineH = subSize + 2.5;
        const totalTextH =
          titleLines.length * titleLineH +
          subLines.length * subLineH +
          timeLines.length * subLineH;

        let cursorY = boxY + (boxH + totalTextH) / 2 - titleSize;

        for (const line of titleLines) {
          targetPage.drawText(line, {
            x: detailX,
            y: cursorY,
            size: titleSize,
            font: fontBold,
            color: rgb(0, 0, 0),
          });
          cursorY -= titleLineH;
        }
        cursorY -= 1;
        for (const line of subLines) {
          targetPage.drawText(line, {
            x: detailX,
            y: cursorY,
            size: subSize,
            font,
            color: rgb(0.25, 0.25, 0.25),
          });
          cursorY -= subLineH;
        }
        for (const line of timeLines) {
          targetPage.drawText(line, {
            x: detailX,
            y: cursorY,
            size: subSize,
            font,
            color: rgb(0.4, 0.4, 0.4),
          });
          cursorY -= subLineH;
        }
      }
    }

    // Footer metadata.
    targetPage.drawText(`Document ID: ${documentId}`, {
      x: margin,
      y: 26,
      size: 7,
      font,
      color: rgb(0.5, 0.5, 0.5),
    });
    targetPage.drawText(`Signed: ${signedAt}`, {
      x: margin,
      y: 16,
      size: 7,
      font,
      color: rgb(0.5, 0.5, 0.5),
    });

    const signedBytes = await pdfDoc.save();
    const signedHash = crypto.createHash("sha256").update(signedBytes).digest("hex");

    // One-time manage token (only the hash is persisted).
    const manageToken = crypto.randomBytes(32).toString("hex");
    const manageTokenHash = crypto.createHash("sha256").update(manageToken).digest("hex");
    const manageUrl = `${base}/manage/${documentId}?token=${manageToken}`;

    // Persist only the final signed PDF + metadata (original & signature image are not retained per PRD).
    await writeFile(documentId, "signed.pdf", signedBytes);

    const record: DocumentRecord = {
      id: documentId,
      documentNumber,
      originalFilename: file.name,
      fileType: file.type || (isDocx ? "docx" : "pdf"),
      signerName,
      signerPosition: signerPosition || undefined,
      letterDate,
      signedAt,
      signingPurpose,
      hasSignatureImage: Boolean(signature),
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

    return {
      success: true,
      documentId,
      documentNumber,
      downloadUrl: `/api/documents/${documentId}/download`,
      signedPdfBase64: Buffer.from(signedBytes).toString("base64"),
      verifyUrl,
      manageUrl,
      signedAt,
    };
  } catch (err) {
    console.error("signDocument failed:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return {
      success: false,
      error: `Gagal memproses dokumen: ${detail}`,
    };
  }
}
