"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  CheckCircle,
  AlertCircle,
  FileText,
  User,
  Calendar,
  Target,
  Hash,
  Clock,
  Download,
  ShieldOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PublicDocument } from "@/lib/types";

interface VerificationContentProps {
  document: PublicDocument;
}

export default function VerificationContent({ document: doc }: VerificationContentProps) {
  const status: "VALID" | "REVOKED" = doc.status === "REVOKED" ? "REVOKED" : "VALID";

  const statusConfig =
    status === "VALID"
      ? {
          label: "VALID",
          description: "Dokumen asli, tidak dimodifikasi, dan masih aktif.",
          color:
            "text-green-600 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800",
          Icon: CheckCircle,
        }
      : {
          label: "DIBATALKAN",
          description: "Dokumen ini telah dicabut oleh penerbitnya dan tidak berlaku lagi.",
          color:
            "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800",
          Icon: status === "REVOKED" ? ShieldOff : AlertCircle,
        };
  const { label, description, color, Icon } = statusConfig;

  const formatWaktu = (iso: string) =>
    new Date(iso).toLocaleString("id-ID", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Asia/Makassar",
    });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">
            Verifikasi Dokumen Elektronik
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2">
            QR Sign · ID dokumen <span className="font-mono text-sm">{doc.id}</span>
          </p>
        </div>

        <Card className={cn("border-2", color)}>
          <CardHeader className="text-center">
            <div className={cn("inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold", color)}>
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">{description}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <FileText className="h-4 w-4" /> Nomor Dokumen
                </Label>
                <p className="font-mono text-lg font-medium mt-1">{doc.documentNumber}</p>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <User className="h-4 w-4" /> Penandatangan
                </Label>
                <p className="font-medium mt-1">
                  {doc.signerName}
                  {doc.signerPosition && (
                    <span className="block text-sm text-zinc-500">{doc.signerPosition}</span>
                  )}
                </p>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <Calendar className="h-4 w-4" /> Tanggal Surat
                </Label>
                <p className="font-medium mt-1">{doc.letterDate}</p>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <Clock className="h-4 w-4" /> Tanggal Tanda Tangan
                </Label>
                <p className="font-medium mt-1">{formatWaktu(doc.signedAt)}</p>
              </div>
              <div className="sm:col-span-2 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <Target className="h-4 w-4" /> Tujuan Penandatanganan
                </Label>
                <p className="font-medium mt-1">{doc.signingPurpose}</p>
              </div>
              <div className="sm:col-span-2 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <FileText className="h-4 w-4" /> File
                </Label>
                <p className="font-medium mt-1">
                  {doc.originalFilename}
                  <span className="text-sm text-zinc-500">
                    {" "}· {doc.fileType.toUpperCase()}
                    {doc.hasSignatureImage ? " · tanda tangan gambar tercantum" : " · tanda tangan teks otomatis"}
                  </span>
                </p>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h4 className="font-medium text-zinc-900 dark:text-zinc-100">
                Integritas Dokumen (SHA-256)
              </h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                  <Label className="flex items-center gap-2 text-sm text-zinc-500">
                    <Hash className="h-4 w-4" /> Hash Dokumen Asli
                  </Label>
                  <p className="font-mono text-xs break-all mt-1">{doc.originalHash}</p>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                  <Label className="flex items-center gap-2 text-sm text-zinc-500">
                    <Hash className="h-4 w-4" /> Hash Dokumen Tertanda
                  </Label>
                  <p className="font-mono text-xs break-all mt-1">{doc.signedHash}</p>
                </div>
              </div>
              <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                <Label className="flex items-center gap-2 text-sm text-zinc-500">
                  <Clock className="h-4 w-4" /> Waktu Penerbitan
                </Label>
                <p className="font-medium mt-1">{formatWaktu(doc.createdAt)}</p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link href={`/api/documents/${doc.id}/download`} className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto">
                  <Download className="mr-2 h-4 w-4" /> Unduh Dokumen Tertanda
                </Button>
              </Link>
              <Link href="/verify" className="w-full sm:w-auto">
                <Button variant="outline" className="w-full sm:w-auto">
                  Verifikasi ID Lain
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
