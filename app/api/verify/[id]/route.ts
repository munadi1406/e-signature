import { NextResponse } from "next/server";
import { getRecord } from "@/lib/store";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import type { PublicDocument } from "@/lib/types";

/**
 * Public verification endpoint.
 * Returns the public document metadata plus a derived verification status:
 * - VALID: document is signed and not revoked
 * - REVOKED: document was revoked by its issuer
 * (NOT_FOUND is returned as a 404 when the id does not exist.)
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(request, {
    prefix: "verify",
    limit: 60,
    windowMs: 60_000,
  });
  if (!rl.allowed) return rateLimitResponse(rl);

  const { id } = await params;
  const record = await getRecord(id);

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

  return NextResponse.json({ status, document: document satisfies PublicDocument });
}
