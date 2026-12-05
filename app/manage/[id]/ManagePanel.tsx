"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { revokeDocument } from "@/app/actions/revoke";
import { toast } from "sonner";
import { AlertCircle, CheckCircle, Loader2, ShieldOff } from "lucide-react";

interface ManagePanelProps {
  documentId: string;
  documentNumber: string;
  token: string;
  tokenValid: boolean;
  initialStatus: "SIGNED" | "REVOKED";
}

export default function ManagePanel({
  documentId,
  documentNumber,
  token,
  tokenValid,
  initialStatus,
}: ManagePanelProps) {
  const [status, setStatus] = useState<"SIGNED" | "REVOKED">(initialStatus);
  const [revoking, setRevoking] = useState(false);

  const handleRevoke = async () => {
    setRevoking(true);
    const result = await revokeDocument(documentId, token);
    if (result.success) {
      setStatus("REVOKED");
      toast.success("Dokumen berhasil dibatalkan. Verifikasi kini menunjukkan status DIBATALKAN.");
    } else {
      toast.error(result.error ?? "Gagal membatalkan dokumen.");
    }
    setRevoking(false);
  };

  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4 flex items-start justify-center">
        <Card className="max-w-md w-full mt-24 border-red-200 dark:border-red-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="h-5 w-5" /> Token Tidak Valid
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Link pengelolaan ini tidak valid atau token-nya sudah kadaluarsa.
              Hanya pemegang link asli yang dapat mengelola dokumen.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">Kelola Dokumen</h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2">
            Nomor dokumen: <span className="font-mono">{documentNumber}</span>
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Status Dokumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className={
                status === "REVOKED"
                  ? "p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
                  : "p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-200"
              }
            >
              <div className="flex items-center gap-2 font-semibold">
                {status === "REVOKED" ? <ShieldOff className="h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
                {status === "REVOKED" ? "Dokumen telah dibatalkan (REVOKED)" : "Dokumen aktif dan valid (SIGNED)"}
              </div>
            </div>

            <Separator />

            {status === "SIGNED" ? (
              <div className="space-y-3">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Membatalkan dokumen akan membuat semua hasil verifikasi menampilkan status{" "}
                  <strong>DIBATALKAN</strong>. Tindakan ini tidak dapat dibatalkan.
                </p>
                <Button variant="destructive" onClick={handleRevoke} disabled={revoking}>
                  {revoking ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memproses...
                    </>
                  ) : (
                    <>
                      <ShieldOff className="mr-2 h-4 w-4" /> Batalkan Dokumen Ini
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">
                Token pengelolaan sudah digunakan untuk membatalkan dokumen ini.
              </p>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              <Link href={`/verify/${documentId}`}>
                <Button variant="outline">Lihat Halaman Verifikasi</Button>
              </Link>
              <Link href={`/api/documents/${documentId}/download`}>
                <Button variant="outline">Unduh Dokumen</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
