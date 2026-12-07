/**
 * Persistence layer for QR Sign.
 *
 * - When `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set,
 *   records are stored in Supabase Postgres (`documents` table) and files in
 *   Supabase Storage (`documents` bucket).
 * - Otherwise, falls back to the local filesystem (`DATA_DIR`, or `/tmp/qr-sign-data`
 *   on serverless platforms like Vercel where `process.cwd()` is read-only).
 */
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DocStatus, DocumentRecord } from "@/lib/types";

const isServerless = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : isServerless
  ? path.join(os.tmpdir(), "qr-sign-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "documents.json");
const FILES_DIR = path.join(DATA_DIR, "files");

const SUPABASE_BUCKET = "documents";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA256_RE = /^[0-9a-f]{64}$/i;

export function isValidUuid(id: string): boolean {
  return UUID_RE.test(id);
}

export function isValidSha256(hash: string): boolean {
  return SHA256_RE.test(hash);
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function toDbRow(record: DocumentRecord) {
  return {
    id: record.id,
    document_number: record.documentNumber,
    original_filename: record.originalFilename,
    original_file_path: `${record.id}/original`,
    signed_file_path: `${record.id}/signed.pdf`,
    file_type: record.fileType,
    signer_name: record.signerName,
    signer_position: record.signerPosition ?? null,
    letter_date: record.letterDate,
    signed_at: record.signedAt,
    signing_purpose: record.signingPurpose,
    signature_file_path: record.hasSignatureImage ? `${record.id}/signature` : null,
    qr_code_url: record.verifyUrl,
    manage_token_hash: record.manageTokenHash || null,
    original_hash: record.originalHash,
    signed_hash: record.signedHash,
    status: record.status,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  };
}

function fromDbRow(row: Record<string, unknown>): DocumentRecord {
  return {
    id: String(row.id),
    documentNumber: String(row.document_number),
    originalFilename: String(row.original_filename),
    fileType: String(row.file_type),
    signerName: String(row.signer_name),
    signerPosition: row.signer_position ? String(row.signer_position) : undefined,
    letterDate: String(row.letter_date),
    signedAt: String(row.signed_at),
    signingPurpose: String(row.signing_purpose),
    hasSignatureImage: Boolean(row.signature_file_path),
    verifyUrl: String(row.qr_code_url),
    manageUrl: "",
    manageTokenHash: row.manage_token_hash ? String(row.manage_token_hash) : "",
    originalHash: String(row.original_hash),
    signedHash: String(row.signed_hash),
    status: (row.status as DocStatus) ?? "SIGNED",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/** Serialize reads/writes to documents.json to avoid torn writes. */
let queue: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
  queue = run.catch(() => {});
  return run;
}

async function ensureDirs() {
  await fs.mkdir(FILES_DIR, { recursive: true });
}

async function readAll(): Promise<DocumentRecord[]> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(records: DocumentRecord[]): Promise<void> {
  await ensureDirs();
  await fs.writeFile(DB_FILE, JSON.stringify(records, null, 2));
}

export async function saveRecord(record: DocumentRecord): Promise<void> {
  if (!isValidUuid(record.id)) {
    throw new Error("ID dokumen tidak valid.");
  }
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from("documents").upsert(toDbRow(record));
    if (error) {
      throw new Error(`Supabase saveRecord gagal: ${error.message}`);
    }
    return;
  }

  await withLock(async () => {
    const records = await readAll();
    const idx = records.findIndex((r) => r.id === record.id);
    if (idx === -1) records.push(record);
    else records[idx] = record;
    await writeAll(records);
  });
}

export async function getRecord(id: string): Promise<DocumentRecord | null> {
  if (!isValidUuid(id)) return null;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!error && data) return fromDbRow(data as Record<string, unknown>);
  }

  const records = await readAll();
  return records.find((r) => r.id === id) ?? null;
}

export async function getRecordBySignedHash(
  hash: string
): Promise<DocumentRecord | null> {
  const normalized = hash.trim().toLowerCase();
  if (!isValidSha256(normalized)) return null;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("signed_hash", normalized)
      .maybeSingle();
    if (!error && data) return fromDbRow(data as Record<string, unknown>);
  }

  const records = await readAll();
  return (
    records.find((r) => r.signedHash.toLowerCase() === normalized) ?? null
  );
}

export async function updateStatus(
  id: string,
  status: DocStatus
): Promise<DocumentRecord | null> {
  if (!isValidUuid(id)) return null;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("documents")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (!error && data) return fromDbRow(data as Record<string, unknown>);
  }

  return withLock(async () => {
    const records = await readAll();
    const record = records.find((r) => r.id === id);
    if (!record) return null;
    record.status = status;
    record.updatedAt = new Date().toISOString();
    await writeAll(records);
    return record;
  });
}

/** Store a raw file under the document's folder. */
export async function writeFile(
  id: string,
  name: string,
  data: Uint8Array
): Promise<void> {
  if (!isValidUuid(id)) {
    throw new Error("ID dokumen tidak valid.");
  }
  const safeName = path.basename(name);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const contentType = safeName.endsWith(".pdf")
      ? "application/pdf"
      : "application/octet-stream";
    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(`${id}/${safeName}`, data, { contentType, upsert: true });
    if (error) {
      throw new Error(`Supabase storage upload gagal: ${error.message}`);
    }
    return;
  }

  const dir = path.join(FILES_DIR, id);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, safeName), data);
}

export async function readFile(
  id: string,
  name: string
): Promise<Uint8Array | null> {
  if (!isValidUuid(id)) return null;
  const safeName = path.basename(name);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .download(`${id}/${safeName}`);
    if (!error && data) {
      return new Uint8Array(await data.arrayBuffer());
    }
  }

  try {
    return await fs.readFile(path.join(FILES_DIR, id, safeName));
  } catch {
    return null;
  }
}
