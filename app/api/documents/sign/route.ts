import { NextResponse } from "next/server";
import { signDocument } from "@/app/actions/sign-document";

export async function POST(request: Request) {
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
