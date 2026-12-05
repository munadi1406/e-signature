"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black min-h-screen">
      <main className="flex flex-col items-center justify-center p-8 text-center max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight text-black dark:text-zinc-50 mb-6">
          QR Sign
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400 mb-8">
          Aplikasi penandatanganan dokumen elektronik berbasis QR Code yang aman dan terverifikasi.
        </p>
        <div className="flex gap-4">
          <Link href="/documents/create"><Button size="lg">Buat Dokumen Baru</Button></Link>
          <Link href="/verify"><Button variant="outline" size="lg">Verifikasi Dokumen</Button></Link>
        </div>
      </main>
    </div>
  );
}
