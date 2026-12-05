import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getRecord } from "@/lib/store";
import { Card, CardContent } from "@/components/ui/card";
import VerificationContent from "./VerificationContent";

interface Props {
  params: Promise<{ id: string }>;
}

export default function VerifyPage(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
          <Card>
            <CardContent className="p-8">
              <p className="text-zinc-500">Memuat data verifikasi...</p>
            </CardContent>
          </Card>
        </div>
      }
    >
      <DocumentContent {...props} />
    </Suspense>
  );
}

async function DocumentContent({ params }: Props) {
  const { id } = await params;

  const record = await getRecord(id);
  if (!record) {
    notFound();
  }

  const { manageTokenHash, manageUrl, ...publicDoc } = record;
  void manageTokenHash;
  void manageUrl;

  return <VerificationContent document={publicDoc} />;
}
