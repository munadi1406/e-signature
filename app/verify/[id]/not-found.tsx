import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFoundVerify() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <CardTitle className="flex flex-col items-center gap-3 text-zinc-900 dark:text-zinc-100">
            <SearchX className="h-10 w-10 text-zinc-400" />
            Dokumen Tidak Ditemukan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-400 text-center">
            ID dokumen tidak dikenal atau tidak terdaftar di sistem. Periksa kembali ID
            atau pindai QR Code pada dokumen Anda.
          </p>
          <div className="flex flex-col gap-2">
            <Link href="/verify">
              <Button variant="outline" className="w-full">Coba Verifikasi ID Lain</Button>
            </Link>
            <Link href="/">
              <Button className="w-full">Kembali ke Beranda</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
