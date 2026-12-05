import { Suspense } from "react";
import { notFound } from "next/navigation";
import crypto from "crypto";
import { getRecord } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import ManagePanel from "./ManagePanel";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function ManagePage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
          <Card>
            <CardContent className="p-8">
              <p className="text-zinc-500">Memuat data dokumen...</p>
            </CardContent>
          </Card>
        </div>
      }
    >
      <ManageContent {...props} />
    </Suspense>
  );
}

async function ManageContent({ params, searchParams }: Props) {
  const { id } = await params;
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";

  const record = await getRecord(id);
  if (!record) notFound();

  const tokenValid =
    token.length > 0 &&
    crypto.createHash("sha256").update(token).digest("hex") === record.manageTokenHash;

  return (
    <ManagePanel
      documentId={id}
      documentNumber={record.documentNumber}
      token={token}
      tokenValid={tokenValid}
      initialStatus={record.status}
    />
  );
}
