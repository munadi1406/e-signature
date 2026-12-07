"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  ShieldOff,
  FileCheck2,
  FileWarning,
  Upload,
  Download,
  Copy,
  Check,
  Search,
  Info,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicDocument } from "@/lib/types";
import { toast } from "sonner";

interface VerificationContentProps {
  document: PublicDocument;
}

type MatchState =
  | { status: "idle" }
  | { status: "checking"; filename: string }
  | { status: "matched"; filename: string; hash: string }
  | { status: "mismatch"; filename: string; hash: string };

function formatFileType(mimeOrExt: string) {
  const lower = mimeOrExt.toLowerCase();
  if (lower.includes("pdf")) return "PDF";
  if (lower.includes("wordprocessingml") || lower.includes("docx")) return "DOCX (dikonversi ke PDF)";
  return mimeOrExt.toUpperCase();
}

function formatTanggalSurat(dateStr: string) {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(parsed);
}

function formatWaktu(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Makassar",
  }).format(new Date(iso));
}

export default function VerificationContent({
  document: doc,
}: VerificationContentProps) {
  const isRevoked = doc.status === "REVOKED";
  const [match, setMatch] = useState<MatchState>({ status: "idle" });
  const [copiedKey, setCopiedKey] = useState<"signed" | "original" | null>(null);

  const handleCopy = async (text: string, which: "signed" | "original") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(which);
      toast.success("Hash disalin ke clipboard.");
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error("Gagal menyalin hash.");
    }
  };

  const handleFileCheck = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMatch({ status: "checking", filename: file.name });
    try {
      const buffer = await file.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      if (hex === doc.signedHash) {
        setMatch({ status: "matched", filename: file.name, hash: hex });
      } else {
        setMatch({ status: "mismatch", filename: file.name, hash: hex });
      }
    } catch {
      toast.error("Gagal membaca file untuk verifikasi hash.");
      setMatch({ status: "idle" });
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Top navigation bar */}
      <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
          >
            <ArrowLeft className="h-4 w-4 text-zinc-500" />
            QR Sign
          </Link>
          <Link href="/verify">
            <Button variant="ghost" size="sm" className="text-xs">
              <Search className="h-3.5 w-3.5 mr-1.5" />
              Verifikasi ID Lain
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6">
        {/* Page heading */}
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Sertifikat Verifikasi Elektronik
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            {doc.documentNumber}
          </h1>
          <p className="text-xs font-mono text-zinc-500 break-all">
            ID: {doc.id}
          </p>
        </div>

        {/* Status Banner */}
        <div
          className={cn(
            "rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
            isRevoked
              ? "border-amber-300 bg-amber-50/80 dark:border-amber-800 dark:bg-amber-950/40"
              : "border-emerald-300 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/40"
          )}
        >
          <div className="flex items-start gap-3">
            {isRevoked ? (
              <ShieldOff className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    isRevoked
                      ? "bg-amber-200/70 text-amber-900 dark:bg-amber-900 dark:text-amber-100"
                      : "bg-emerald-200/70 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-100"
                  )}
                >
                  {isRevoked ? "DIBATALKAN" : "TERDAFTAR & VALID"}
                </span>
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 mt-1.5">
                {isRevoked
                  ? "Dokumen ini telah dicabut oleh penerbitnya dan tidak lagi berlaku."
                  : "Metadata dokumen tercatat di sistem dan belum pernah dibatalkan."}
              </p>
            </div>
          </div>

          <a
            href={`/api/documents/${doc.id}/download`}
            download={`${doc.documentNumber}-signed.pdf`}
            className="shrink-0"
          >
            <Button size="sm" className="w-full sm:w-auto">
              <Download className="h-4 w-4 mr-1.5" />
              Unduh PDF
            </Button>
          </a>
        </div>

        {/* Client-side File Integrity Matcher */}
        <Card className="border-zinc-200 dark:border-zinc-800 shadow-xs">
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Cocokkan Keaslian File PDF
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Pilih file PDF di perangkat Anda untuk mencocokkan SHA-256. File diproses lokal di browser dan tidak dikirim ke server.
                </p>
              </div>
              <label className="shrink-0 cursor-pointer">
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileCheck}
                  className="hidden"
                />
                <span className="inline-flex items-center justify-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  Pilih File PDF
                </span>
              </label>
            </div>

            {match.status === "matched" && (
              <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 p-3 flex items-start gap-2.5">
                <FileCheck2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-100">
                    FILE COCOK — {match.filename}
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">
                    Hash SHA-256 file Anda identik 100% dengan dokumen tertanda yang diterbitkan.
                  </p>
                </div>
              </div>
            )}

            {match.status === "mismatch" && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/40 p-3 flex items-start gap-2.5">
                <FileWarning className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-rose-900 dark:text-rose-100">
                    FILE TIDAK COCOK — {match.filename}
                  </p>
                  <p className="text-rose-800 dark:text-rose-300">
                    Isi file berbeda dari dokumen tertanda resmi (kemungkinan sudah dimodifikasi atau file lain).
                  </p>
                  <p className="font-mono text-[11px] text-rose-700 dark:text-rose-400 break-all">
                    Hash file Anda: {match.hash}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Document Details */}
        <Card className="border-zinc-200 dark:border-zinc-800 shadow-xs">
          <CardContent className="p-5 sm:p-6 space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
                Informasi Penandatanganan
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt className="text-xs font-medium text-zinc-500">Penandatangan</dt>
                  <dd className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {doc.signerName}
                  </dd>
                  {doc.signerPosition && (
                    <dd className="text-xs text-zinc-500 mt-0.5">{doc.signerPosition}</dd>
                  )}
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">Tanggal Surat</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {formatTanggalSurat(doc.letterDate)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">Waktu Tanda Tangan (WITA)</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {formatWaktu(doc.signedAt)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-zinc-500">Dokumen Sumber</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100 break-all">
                    {doc.originalFilename}
                  </dd>
                  <dd className="text-xs text-zinc-500 mt-0.5">
                    {formatFileType(doc.fileType)} ·{" "}
                    {doc.hasSignatureImage ? "Gambar tanda tangan" : "Tanda tangan teks otomatis"}
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-zinc-500">Tujuan Penandatanganan</dt>
                  <dd className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
                    {doc.signingPurpose}
                  </dd>
                </div>
              </dl>
            </div>

            <Separator />

            {/* SHA-256 Hashes */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Sidik Jari Kriptografis (SHA-256)
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-zinc-500">Hash Dokumen Tertanda</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(doc.signedHash, "signed")}
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      aria-label="Salin hash dokumen tertanda"
                    >
                      {copiedKey === "signed" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="font-mono text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300 break-all">
                    {doc.signedHash}
                  </p>
                </div>

                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-zinc-500">Hash Dokumen Asli</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(doc.originalHash, "original")}
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      aria-label="Salin hash dokumen asli"
                    >
                      {copiedKey === "original" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="font-mono text-[11px] leading-relaxed text-zinc-700 dark:text-zinc-300 break-all">
                    {doc.originalHash}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Verification Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 text-xs text-zinc-500">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-zinc-400" />
          <p>
            Peringatan: QR Sign memverifikasi integritas file dan metadata yang tercatat saat penandatanganan. Identitas fisik penandatangan tidak diverifikasi secara KYC oleh sistem ini.
          </p>
        </div>
      </main>
    </div>
  );
}
