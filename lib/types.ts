export type DocStatus = "SIGNED" | "REVOKED";

export type StampMode = "qr_only" | "qr_with_details";

export interface StampPlacement {
  mode: StampMode;
  /** 0-based page index where the stamp will be placed. */
  pageIndex: number;
  /** Normalized 0..1 coordinates relative to the page top-left. */
  xRatio: number;
  yRatio: number;
  wRatio: number;
  hRatio: number;
  /** Hex color for QR code modules (e.g. "#000000"). */
  qrColor: string;
  /** Whether to show signer initials badge at the center of the QR code. */
  showInitials: boolean;
  /** Custom 1-3 character initials; falls back to derived initials from signerName. */
  qrInitials?: string;
}

/**
 * A signed document record. This is the single source of truth for both the
 * server (store) and the verification UI. Kept in `lib/types.ts` (pure, no
 * Node imports) so it can be imported from client components.
 */
export interface DocumentRecord {
  id: string;
  documentNumber: string;
  originalFilename: string;
  fileType: string;
  signerName: string;
  signerPosition?: string;
  /** ISO date (yyyy-mm-dd) of the letter itself. */
  letterDate: string;
  /** ISO timestamp (UTC) when the document was signed, set by the server. */
  signedAt: string;
  signingPurpose: string;
  hasSignatureImage: boolean;
  /** Public URL of the verification page (encoded in the QR code). */
  verifyUrl: string;
  /** URL with a one-time manage token in the query string. */
  manageUrl: string;
  /** SHA-256 of the manage token. Only the hash is persisted. */
  manageTokenHash: string;
  originalHash: string;
  signedHash: string;
  status: DocStatus;
  createdAt: string;
  updatedAt: string;
}

/** The public subset of a record returned to verification consumers. */
export type PublicDocument = Pick<
  DocumentRecord,
  | "id"
  | "documentNumber"
  | "originalFilename"
  | "fileType"
  | "signerName"
  | "signerPosition"
  | "letterDate"
  | "signedAt"
  | "signingPurpose"
  | "hasSignatureImage"
  | "verifyUrl"
  | "originalHash"
  | "signedHash"
  | "status"
  | "createdAt"
>;
