"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Search,
  Upload,
  FileCheck2,
  FileWarning,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicDocument } from "@/lib/types";
import VerificationContent from "./[id]/VerificationContent";
import { toast } from "sonner";

type TabMode = "upload" | "id";

type UploadVerifyState =
  | { kind: "idle" }
  | { kind: "hashing"; filename: string }
  | { kind: "found"; filename: string; hash: string; document: PublicDocument }
  | { kind: "not_found"; filename: string; hash: string };

const UUID_EXTRACT_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export default function VerifyPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabMode>("upload");
  const [inputId, setInputId] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<UploadVerifyState>({
    kind: "idle",
  });

  const processFile = async (file: File) => {
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      toast.error("Gunakan file PDF hasil tanda tangan (.pdf).");
      return;
    }

    setUploadState({ kind: "hashing", filename: file.name });
    try {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      const hash = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const res = await fetch("/api/verify/by-hash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hash }),
      });

      if (res.status === 429) {
        toast.error("Terlalu banyak permintaan. Coba lagi sebentar.");
        setUploadState({ kind: "idle" });
        return;
      }

      const data = await res.json();
      if (res.ok && data.document) {
        setUploadState({
          kind: "found",
          filename: file.name,
          hash,
          document: data.document as PublicDocument,
        });
      } else {
        setUploadState({
          kind: "not_found",
          filename: file.name,
          hash,
        });
      }
    } catch {
      toast.error("Gagal memproses file PDF.");
      setUploadState({ kind: "idle" });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = inputId.trim().match(UUID_EXTRACT_RE);
    if (!match) {
      toast.error("Masukkan Document ID (UUID) atau link verifikasi yang valid.");
      return;
    }
    router.push(`/verify/${match[0]}`);
  };

  // When a file matches a registered signed document, show full certificate + match badge.
  if (uploadState.kind === "found") {
    return (
      <div>
        <div className="bg-emerald-600 text-white text-xs sm:text-sm py-2.5 px-4">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <FileCheck2 className="h-4 w-4 shrink-0" />
              <span>
                FILE COCOK: <strong>{uploadState.filename}</strong> terverifikasi identik (SHA-256).
              </span>
            </div>
            <button
              type="button"
              onClick={() => setUploadState({ kind: "idle" })}
              className="underline text-emerald-100 hover:text-white text-xs"
            >
              Cek File Lain
            </button>
          </div>
        </div>
        <VerificationContent document={uploadState.document} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4 text-zinc-500" />
            QR Sign
          </Link>
          <Link href="/documents/create">
            <Button variant="outline" size="sm" className="text-xs">
              Tandatangani Dokumen
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-10 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Verifikasi Keaslian
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Verifikasi Dokumen Elektronik
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Unggah file PDF tertanda untuk mencocokkan sidik jari SHA-256 secara otomatis, atau masukkan ID dokumen.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md py-2 text-xs sm:text-sm font-medium transition-colors",
              tab === "upload"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
            )}
          >
            <Upload className="h-4 w-4" />
            Upload Dokumen PDF
          </button>
          <button
            type="button"
            onClick={() => setTab("id")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md py-2 text-xs sm:text-sm font-medium transition-colors",
              tab === "id"
                ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xs"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
            )}
          >
            <Hash className="h-4 w-4" />
            Masukkan ID Dokumen
          </button>
        </div>

        {tab === "upload" ? (
          <Card className="border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardContent className="p-6 space-y-5">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors",
                  dragOver
                    ? "border-zinc-900 bg-zinc-100 dark:border-zinc-200 dark:bg-zinc-800/60"
                    : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-600"
                )}
              >
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={uploadState.kind === "hashing"}
                />
                {uploadState.kind === "hashing" ? (
                  <>
                    <Loader2 className="h-10 w-10 text-zinc-500 animate-spin mb-3" />
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      Menghitung SHA-256 &amp; mencocokkan {uploadState.filename}...
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-zinc-400 mb-3" />
                    <p className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
                      Seret &amp; lepas file PDF di sini, atau klik untuk memilih
                    </p>
                    <p className="text-xs text-zinc-500 mt-1.5 max-w-md">
                      Privasi terjaga: file Anda diproses lokal di browser untuk menghitung hash SHA-256 dan tidak pernah diunggah ke server.
                    </p>
                  </>
                )}
              </label>

              {uploadState.kind === "not_found" && (
                <div className="rounded-lg border border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 p-4 flex items-start gap-3">
                  <FileWarning className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1.5 text-xs">
                    <p className="font-semibold text-rose-900 dark:text-rose-100 text-sm">
                      FILE TIDAK COCOK / TIDAK TERDAFTAR
                    </p>
                    <p className="text-rose-800 dark:text-rose-300">
                      File <strong>{uploadState.filename}</strong> tidak cocok dengan dokumen tertanda mana pun di QR Sign. Kemungkinan file telah diubah, merupakan dokumen asli sebelum ditandatangani, atau bukan diterbitkan oleh sistem ini.
                    </p>
                    <p className="font-mono text-[11px] text-rose-700 dark:text-rose-400 break-all">
                      SHA-256: {uploadState.hash}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-zinc-200 dark:border-zinc-800 shadow-xs">
            <CardContent className="p-6">
              <form onSubmit={handleIdSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="documentId">Document ID atau Link Verifikasi</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <Input
                      id="documentId"
                      value={inputId}
                      onChange={(e) => setInputId(e.target.value)}
                      placeholder="Contoh: 537bd6c6-0550-4d94-bc2c-2dbc7bacdca6"
                      className="pl-9 font-mono text-xs sm:text-sm"
                      autoFocus
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Buka Halaman Verifikasi
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="flex items-start gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 text-xs text-zinc-500">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
          <p>
            Setiap dokumen yang ditandatangani lewat QR Sign memiliki hash SHA-256 unik. Perubahan 1 byte saja pada PDF akan menghasilkan hash yang berbeda dan terdeteksi tidak cocok.
          </p>
        </div>
      </main>
    </div>
  );
}
