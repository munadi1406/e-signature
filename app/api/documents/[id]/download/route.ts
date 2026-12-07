import { getRecord, readFile } from "@/lib/store";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(request, {
    prefix: "doc-download",
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl);

  const { id } = await params;
  const record = await getRecord(id);
  if (!record) {
    return new Response("Dokumen tidak ditemukan", { status: 404 });
  }

  const bytes = await readFile(id, "signed.pdf");
  if (!bytes) {
    return new Response("File dokumen tidak tersedia", { status: 404 });
  }

  const body = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const filename = `${record.documentNumber}-signed.pdf`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(bytes.byteLength),
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
