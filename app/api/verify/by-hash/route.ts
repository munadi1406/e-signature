import { NextResponse } from "next/server";
import { getRecordBySignedHash, isValidSha256 } from "@/lib/store";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import type { PublicDocument } from "@/lib/types";

export async function POST(request: Request) {
  const rl = checkRateLimit(request, {
    prefix: "verify-hash",
    limit: 30,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl);

  let body: { hash?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "INVALID_REQUEST", document: null, error: "Payload tidak valid." },
      { status: 400 }
    );
  }

  const hash = typeof body.hash === "string" ? body.hash.trim().toLowerCase() : "";
  if (!isValidSha256(hash)) {
    return NextResponse.json(
      { status: "INVALID_REQUEST", document: null, error: "Format SHA-256 tidak valid." },
      { status: 400 }
    );
  }

  const record = await getRecordBySignedHash(hash);
  if (!record) {
    return NextResponse.json(
      { status: "NOT_FOUND", document: null },
      { status: 404 }
    );
  }

  const { manageTokenHash, manageUrl, ...document } = record;
  void manageTokenHash;
  void manageUrl;

  const status = record.status === "REVOKED" ? "REVOKED" : "VALID";
  return NextResponse.json({
    status,
    document: document satisfies PublicDocument,
  });
}
