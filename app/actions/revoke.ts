"use server";

import crypto from "crypto";
import { getRecord, updateStatus } from "@/lib/store";

export interface RevokeResult {
  success: boolean;
  error?: string;
}

/**
 * Revoke a signed document using its one-time manage token. Only the SHA-256
 * hash of the token is persisted, so a stolen token cannot be used without
 * being the exact value that was issued.
 */
export async function revokeDocument(
  documentId: string,
  token: string
): Promise<RevokeResult> {
  const record = await getRecord(documentId);
  if (!record) {
    return { success: false, error: "Dokumen tidak ditemukan." };
  }
  if (!token) {
    return { success: false, error: "Token pengelolaan tidak valid." };
  }
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expected = record.manageTokenHash || "";
  const valid =
    expected.length === tokenHash.length &&
    crypto.timingSafeEqual(
      Buffer.from(tokenHash, "utf8"),
      Buffer.from(expected, "utf8")
    );
  if (!valid) {
    return { success: false, error: "Token pengelolaan tidak valid atau sudah kedaluwarsa." };
  }
  if (record.status === "REVOKED") {
    return { success: false, error: "Dokumen sudah dibatalkan sebelumnya." };
  }

  await updateStatus(documentId, "REVOKED");
  return { success: true };
}
