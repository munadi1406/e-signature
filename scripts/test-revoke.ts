/**
 * Revocation end-to-end test against the running server (default port 3010).
 *
 *   npx tsx scripts/test-revoke.ts <documentId> <manageToken>
 *
 * 1. revokes the document through the real server action (revokeDocument)
 * 2. re-checks /api/verify/<id> — must now report status "REVOKED"
 * 3. revokes again — must be rejected (token is one-time / already used)
 * 4. checks /verify/<id> HTML shows the DIBATALKAN state
 */
import { revokeDocument } from "../app/actions/revoke";

const PORT = process.env.PORT || "3010";
const base = `http://localhost:${PORT}`;

async function main() {
  const [id, token] = process.argv.slice(2);
  if (!id || !token) {
    console.error("usage: test-revoke.ts <documentId> <manageToken>");
    process.exit(1);
  }

  // 1. Revoke via the real action.
  const res = await revokeDocument(id, token);
  console.log("1) revoke with valid token ->", res.success ? "OK" : `FAIL: ${res.error}`);

  // 2. Verify API must now say REVOKED.
  const api = await (await fetch(`${base}/api/verify/${id}`)).json() as { status: string };
  console.log("2) /api/verify status ->", api.status, api.status === "REVOKED" ? "OK" : "FAIL");

  // 3. Second revoke must fail (one-time token, record already revoked).
  const res2 = await revokeDocument(id, token);
  console.log(
    "3) second revoke ->",
    res2.success ? "FAIL: should have been rejected" : `OK (rejected: ${res2.error})`
  );

  // 4. Verify page HTML shows the revoked state.
  const html = await fetch(`${base}/verify/${id}`).then((r) => r.text());
  const showsRevoked = html.includes("DIBATALKAN") || html.includes("dibatalkan");
  console.log("4) /verify page shows revoked state ->", showsRevoked ? "OK" : "FAIL");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
