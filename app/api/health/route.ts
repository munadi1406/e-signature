import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: Request) {
  if (process.env.NODE_ENV === "production") {
    const secret = process.env.HEALTH_SECRET;
    const provided = request.headers.get("x-health-secret");
    if (!secret || provided !== secret) {
      return NextResponse.json({ status: "ok" });
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const isServerless = Boolean(
    process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  );

  if (!url || !serviceKey) {
    return NextResponse.json({
      storageMode: isServerless ? "local-tmp (ephemeral)" : "local-fs",
      hasSupabaseUrl: Boolean(url),
      hasServiceRoleKey: Boolean(serviceKey),
      note: "Set NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di Vercel Environment Variables lalu Redeploy.",
    });
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: dbError } = await supabase
    .from("documents")
    .select("id")
    .limit(1);

  const { error: bucketError } = await supabase.storage.getBucket("documents");

  return NextResponse.json({
    storageMode: "supabase",
    hasSupabaseUrl: true,
    hasServiceRoleKey: true,
    dbOk: !dbError,
    dbError: dbError?.message ?? null,
    bucketOk: !bucketError,
    bucketError: bucketError?.message ?? null,
  });
}
