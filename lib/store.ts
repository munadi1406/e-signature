/**
 * Local, file-backed store.
 *
 * This is the storage + persistence layer for the MVP. It works entirely on
 * the local filesystem so the public, no-login flow runs out of the box with
 * no external services. In production this module is the seam to swap for
 * Supabase (Postgres for records + Storage for files); the rest of the app
 * only talks to these functions.
 *
 * Layout:
 *   data/
 *     documents.json            // array of DocumentRecord
 *     files/{id}/signed.pdf     // the final, downloadable document
 *     files/{id}/original       // original bytes (PDF or DOCX)
 *     files/{id}/signature      // optional signature image
 */
import { promises as fs } from "fs";
import path from "path";
import type { DocStatus, DocumentRecord } from "@/lib/types";

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "documents.json");
const FILES_DIR = path.join(DATA_DIR, "files");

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
  await withLock(async () => {
    const records = await readAll();
    const idx = records.findIndex((r) => r.id === record.id);
    if (idx === -1) records.push(record);
    else records[idx] = record;
    await writeAll(records);
  });
}

export async function getRecord(id: string): Promise<DocumentRecord | null> {
  const records = await readAll();
  return records.find((r) => r.id === id) ?? null;
}

export async function updateStatus(
  id: string,
  status: DocStatus
): Promise<DocumentRecord | null> {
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
  const dir = path.join(FILES_DIR, id);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), data);
}

export async function readFile(
  id: string,
  name: string
): Promise<Uint8Array | null> {
  try {
    return await fs.readFile(path.join(FILES_DIR, id, name));
  } catch {
    return null;
  }
}
