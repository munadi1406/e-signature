import { NextResponse } from "next/server";
import { getRecord } from "@/lib/store";
import type { PublicDocument } from "@/lib/types";

/**
 * Public verification endpoint.
 * Returns the public document metadata plus a derived verification status:
 * - VALID: document is signed and not revoked
 * - REVOKED: document was revoked by its issuer
 * (NOT_FOUND is returned as a 404 when the id does not exist.)
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
