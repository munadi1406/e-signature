import { NextResponse } from "next/server";
import { getRecord } from "@/lib/store";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import type { PublicDocument } from "@/lib/types";

/** Public read of a signed document's metadata (no file contents). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(request, {
    prefix: "doc-read",
    limit: 60,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl);

  const { id } = await params;
  const record = await getRecord(id);
  if (!record) {
    return NextResponse.json({ error: "Dokumen tidak ditemukan" }, { status: 404 });
  }

  // Drop the one-time manage material; everything else is public.
  const { manageTokenHash, manageUrl, ...publicDoc } = record;

  return NextResponse.json({ document: publicDoc satisfies PublicDocument });
}
