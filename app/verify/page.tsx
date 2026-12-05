"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Search, CheckCircle, XCircle, AlertCircle, FileText, Calendar, User, Target, Hash, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface VerificationResult {
  status: "VALID" | "INVALID" | "REVOKED" | "NOT_FOUND";
  document: {
    documentNumber: string;
    signerName: string;
    letterDate: string;
    signedAt: string;
    signingPurpose: string;
    originalFilename: string;
    originalHash: string;
    signedHash: string;
    createdAt: string;
  } | null;
}

export default function VerifyPage() {
  const [inputId, setInputId] = useState("");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  const verifyDocument = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/verify/${id}`);
      const data = await res.json();
      setResult(data);
      // Save to recent
      setRecentIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 5));
    } catch {
      setResult({ status: "NOT_FOUND", document: null });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputId.trim()) verifyDocument(inputId.trim());
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "VALID":
        return { label: "VALID", color: "text-green-600 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800", icon: CheckCircle };
      case "INVALID":
        return { label: "TIDAK VALID", color: "text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800", icon: XCircle };
      case "REVOKED":
        return { label: "DIBATALKAN", color: "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800", icon: AlertCircle };
      default:
        return { label: "TIDAK DITEMUKAN", color: "text-zinc-600 bg-zinc-50 border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700", icon: AlertCircle };
    }
  };

  if (result) {
    const config = getStatusConfig(result.status);
    const Icon = config.icon;

    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">Hasil Verifikasi Dokumen</h1>
            <p className="text-zinc-600 dark:text-zinc-400 mt-2">Detail verifikasi untuk ID: {inputId}</p>
          </div>

          <Card className={cn("border-2", config.color.replace("text-", "border-"))}>
            <CardHeader className="text-center">
              <div className={cn("inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold", config.color)}>
                <Icon className="h-5 w-5" />
                <span>{config.label}</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {result.document && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <FileText className="h-4 w-4" /> Nomor Dokumen
                      </Label>
                      <p className="font-mono text-lg font-medium">{result.document.documentNumber}</p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <User className="h-4 w-4" /> Penandatangan
                      </Label>
                      <p className="font-medium">{result.document.signerName}</p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <Calendar className="h-4 w-4" /> Tanggal Surat
                      </Label>
                      <p className="font-medium">{result.document.letterDate}</p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <Clock className="h-4 w-4" /> Tanggal Tanda Tangan
                      </Label>
                      <p className="font-medium">{new Date(result.document.signedAt).toLocaleString("id-ID")}</p>
                    </div>
                    <div className="sm:col-span-2 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <Target className="h-4 w-4" /> Tujuan Penandatanganan
                      </Label>
                      <p className="font-medium">{result.document.signingPurpose}</p>
                    </div>
                    <div className="sm:col-span-2 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <FileText className="h-4 w-4" /> File Asli
                      </Label>
                      <p className="font-medium">{result.document.originalFilename}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium text-zinc-900 dark:text-zinc-100">Integritas Dokumen (SHA-256)</h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                        <Label className="flex items-center gap-2 text-sm text-zinc-500">
                          <Hash className="h-4 w-4" /> Hash Dokumen Asli
                        </Label>
                        <p className="font-mono text-xs break-all mt-1">{result.document.originalHash}</p>
                      </div>
                      <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                        <Label className="flex items-center gap-2 text-sm text-zinc-500">
                          <Hash className="h-4 w-4" /> Hash Dokumen Tertanda
                        </Label>
                        <p className="font-mono text-xs break-all mt-1">{result.document.signedHash}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
                      <Label className="flex items-center gap-2 text-sm text-zinc-500">
                        <Clock className="h-4 w-4" /> Waktu Penerbitan
                      </Label>
                      <p className="font-medium">{new Date(result.document.createdAt).toLocaleString("id-ID")}</p>
                    </div>
                  </div>
                </>
              )}

              <div className="pt-4 flex justify-center gap-4">
                <Button variant="outline" onClick={() => { setResult(null); setInputId(""); }}>
                  Verifikasi Lagi
                </Button>
                <Button onClick={() => window.location.href = "/"}>
                  Kembali ke Beranda
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">Verifikasi Dokumen</h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2">
            Masukkan ID dokumen atau pindai QR Code untuk memeriksa keaslian dokumen
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Masukkan ID Dokumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="documentId">Document ID</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
                  <Input
                    id="documentId"
                    value={inputId}
                    onChange={(e) => setInputId(e.target.value)}
                    placeholder="Masukkan Document ID (UUID)"
                    className="pl-10"
                    autoFocus
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Memverifikasi..." : "Verifikasi"}
              </Button>
            </form>

            {recentIds.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-zinc-200 dark:border-zinc-700">
                <p className="text-sm text-zinc-500">Verifikasi Terbaru:</p>
                <div className="flex flex-wrap gap-2">
                  {recentIds.map((id) => (
                    <Button
                      key={id}
                      variant="outline"
                      size="sm"
                      onClick={() => { setInputId(id); verifyDocument(id); }}
                    >
                      {id.slice(0, 8)}...
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4">
              <Button variant="link" onClick={() => window.location.href = "/"}>
                ← Kembali ke Beranda
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-8">
          <CardContent className="pt-0">
            <div className="text-sm text-zinc-600 dark:text-zinc-400 space-y-2">
              <h4 className="font-medium text-zinc-900 dark:text-zinc-100">Informasi Verifikasi:</h4>
              <ul className="list-disc list-inside space-y-1">
                <li>Status <strong>VALID</strong>: Dokumen asli, tidak dimodifikasi, dan masih aktif</li>
                <li>Status <strong>TIDAK VALID</strong>: Dokumen telah dimodifikasi setelah ditandatangani (hash tidak cocok)</li>
                <li>Status <strong>DIBATALKAN</strong>: Dokumen dicabut oleh penerbit</li>
                <li>Verifikasi memeriksa: ID dokumen, status, dan integritas file (SHA-256)</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
