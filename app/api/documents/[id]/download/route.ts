import { getRecord, readFile } from "@/lib/store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
