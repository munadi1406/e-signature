import { NextResponse } from "next/server";
import { signDocument } from "@/app/actions/sign-document";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    prefix: "sign",
    limit: 10,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const formData = await request.formData();
    const result = await signDocument(formData);
    return NextResponse.json(result, {
      status: result.success ? 200 : 400,
    });
  } catch (err) {
    console.error("POST /api/documents/sign error:", err);
    const detail = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: `Gagal memproses dokumen: ${detail}` },
      { status: 500 }
    );
  }
}
