import { NextResponse } from "next/server";
import { getRecord } from "@/lib/store";
import type { PublicDocument } from "@/lib/types";

/** Public read of a signed document's metadata (no file contents). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const record = await getRecord(id);
  if (!record) {
    return NextResponse.json({ error: "Dokumen tidak ditemukan" }, { status: 404 });
  }

  // Drop the one-time manage material; everything else is public.
  const { manageTokenHash, manageUrl, ...publicDoc } = record;

  return NextResponse.json({ document: publicDoc satisfies PublicDocument });
}
