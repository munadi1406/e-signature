"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { FileText, User, Calendar, PenTool, Eye, CheckCircle, ArrowLeft, ArrowRight, Loader2, AlertCircle, CheckCircle2, Download, Copy, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SignResult } from "@/app/actions/sign-document";
import { SignaturePlacementCanvas, getDefaultBoxRatios } from "@/components/SignaturePlacementCanvas";
import type { StampPlacement } from "@/lib/types";
import { toast } from "sonner";

const steps = [
  { id: 1, title: "Upload Dokumen", icon: FileText },
  { id: 2, title: "Info Penandatangan", icon: User },
  { id: 3, title: "Tanda Tangan (Opsional)", icon: PenTool },
  { id: 4, title: "Preview", icon: Eye },
  { id: 5, title: "Konfirmasi", icon: CheckCircle },
];

const MAX_DOC_BYTES = 20 * 1024 * 1024;
const MAX_SIG_BYTES = 1 * 1024 * 1024;

const schema = z.object({
  signerName: z.string().min(2, "Nama minimal 2 karakter"),
  signerPosition: z.string().optional(),
  letterDate: z.string().min(1, "Tanggal surat wajib diisi"),
  signingPurpose: z.string().min(5, "Tujuan minimal 5 karakter"),
});

type FormData = z.infer<typeof schema>;

const INITIAL_BOX = getDefaultBoxRatios("qr_with_details", 595.28, 841.89);
const DEFAULT_PLACEMENT: StampPlacement = {
  mode: "qr_with_details",
  pageIndex: 0,
  xRatio: Math.max(0, 1 - INITIAL_BOX.wRatio - 0.06),
  yRatio: Math.max(0, 1 - INITIAL_BOX.hRatio - 0.06),
  wRatio: INITIAL_BOX.wRatio,
  hRatio: INITIAL_BOX.hRatio,
  qrColor: "#000000",
  showInitials: false,
  qrInitials: "",
};

export default function CreateDocumentPage() {
  const [step, setStep] = useState(1);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [placement, setPlacement] = useState<StampPlacement>(DEFAULT_PLACEMENT);

  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {},
  });

  React.useEffect(() => {
    setValue("letterDate", new Date().toISOString().split("T")[0]);
  }, [setValue]);

  const next = async () => {
    if (step === 1) {
      if (!originalFile) {
        const msg = "File dokumen wajib diunggah sebelum melanjutkan.";
        setFileError(msg);
        toast.error(msg);
        return;
      }
      if (originalFile.size > MAX_DOC_BYTES) {
        const msg = "Ukuran dokumen maksimal 20 MB.";
        setFileError(msg);
        toast.error(msg);
        return;
      }
      setFileError(null);
    }

    if (step === 2) {
      const valid = await trigger(["signerName", "letterDate", "signingPurpose"]);
      if (!valid) {
        toast.error("Lengkapi informasi penandatangan terlebih dahulu.");
        return;
      }
    }

    setStep((s) => Math.min(s + 1, 5));
  };
  const prev = () => setStep((s) => Math.max(s - 1, 1));

  const onDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      setFileError("Ukuran dokumen maksimal 20 MB.");
      toast.error("Ukuran dokumen maksimal 20 MB.");
      return;
    }
    setFileError(null);
    setOriginalFile(file);
  };

  const onSignatureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_SIG_BYTES) {
      setSignatureError("Ukuran gambar tanda tangan maksimal 1 MB.");
      toast.error("Ukuran gambar tanda tangan maksimal 1 MB.");
      return;
    }
    setSignatureError(null);
    setSignatureFile(file);
  };

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SignResult | null>(null);
  const [docKey, setDocKey] = useState(0);
  const [sigKey, setSigKey] = useState(0);
  const [copied, setCopied] = useState<"verify" | "manage" | null>(null);

  const copyText = async (text: string, which: "verify" | "manage") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      toast.success("Link disalin ke clipboard.");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Gagal menyalin link. Salin secara manual.");
    }
  };

  const handleReset = () => {
    setResult(null);
    setStep(1);
    setOriginalFile(null);
    setSignatureFile(null);
    setFileError(null);
    setSignatureError(null);
    setPlacement(DEFAULT_PLACEMENT);
    setDocKey((k) => k + 1);
    setSigKey((k) => k + 1);
  };

  /** Download the signed PDF right after the wizard succeeds. */
  const downloadSignedPdf = async (res: SignResult) => {
    try {
      let blob: Blob;
      if (res.signedPdfBase64) {
        const binary = atob(res.signedPdfBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        blob = new Blob([bytes], { type: "application/pdf" });
      } else if (res.downloadUrl) {
        const dl = await fetch(res.downloadUrl);
        if (!dl.ok) throw new Error(`HTTP ${dl.status}`);
        blob = await dl.blob();
      } else {
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${res.documentNumber ?? "dokumen"}-signed.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Unduhan otomatis gagal — gunakan tombol Unduh Dokumen PDF.");
    }
  };

  const onInvalid = () => {
    toast.error("Data penandatangan belum lengkap atau tidak valid. Silakan periksa Langkah 2.");
    setStep(2);
  };

  const onSubmit = async (data: FormData) => {
    if (!originalFile) {
      toast.error("File dokumen belum diunggah. Silakan unggah di Langkah 1.");
      setStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("file", originalFile);
      if (signatureFile) {
        formData.append("signatureFile", signatureFile);
      }
      formData.append("signerName", data.signerName);
      if (data.signerPosition) formData.append("signerPosition", data.signerPosition);
      formData.append("letterDate", data.letterDate);
      formData.append("signingPurpose", data.signingPurpose);
      formData.append("stampMode", placement.mode);
      formData.append("pageIndex", String(placement.pageIndex));
      formData.append("xRatio", String(placement.xRatio));
      formData.append("yRatio", String(placement.yRatio));
      formData.append("wRatio", String(placement.wRatio));
      formData.append("hRatio", String(placement.hRatio));
      formData.append("qrColor", placement.qrColor);
      formData.append("showInitials", String(placement.showInitials));
      if (placement.qrInitials) formData.append("qrInitials", placement.qrInitials);

      const resp = await fetch("/api/documents/sign", {
        method: "POST",
        body: formData,
      });
      const res: SignResult = await resp.json();

      if (!res.success) {
        toast.error(res.error ?? "Gagal memproses dokumen.");
      } else {
        setResult(res);
        toast.success("Dokumen berhasil ditandatangani!");
        await downloadSignedPdf(res);
      }
    } catch (err) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menandatangani");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 sm:text-3xl">Buat Dokumen Baru</h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2">Ikuti 5 langkah mudah untuk menandatangani dokumen Anda</p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <p className="mb-3 text-center text-sm font-medium text-zinc-600 dark:text-zinc-400 sm:hidden">
            Langkah {step} dari {steps.length} · {steps[step - 1].title}
          </p>
          <div className="flex items-start">
            {steps.map((s, i) => (
              <React.Fragment key={s.id}>
                <div className="flex w-14 shrink-0 flex-col items-center sm:w-auto">
                  <div
                    className={cn(
                      "relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors sm:h-10 sm:w-10 sm:text-sm",
                      step >= s.id
                        ? "bg-black text-white dark:bg-white dark:text-black"
                        : "bg-zinc-200 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400"
                    )}
                  >
                    {step > s.id ? (
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                    ) : (
                      <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </div>
                  <span className="mt-1.5 hidden max-w-[90px] text-center text-xs text-zinc-600 dark:text-zinc-400 sm:block">
                    {s.title}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div
                    className={cn(
                      "mt-[15px] h-0.5 min-w-3 flex-1 rounded sm:mt-[19px]",
                      step > i
                        ? "bg-black dark:bg-white"
                        : "bg-zinc-200 dark:bg-zinc-700"
                    )}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
          <Progress value={(step / 5) * 100} className="mt-4 h-2" />
        </div>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
          {/* Step 1: Upload Document */}
          {step === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Upload Dokumen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                    originalFile ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "border-zinc-300 dark:border-zinc-700"
                  )}
                >
                  <input
                    type="file"
                    key={`doc-${docKey}`}
                    accept=".pdf,.docx"
                    className="hidden"
                    id="document-upload"
                    name="file"
                    onChange={onDocumentFileChange}
                    disabled={!!originalFile}
                  />
                  <Label htmlFor="document-upload" className="cursor-pointer">
                    <FileText className="mx-auto h-12 w-12 text-zinc-400 mb-4" />
                    <p className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                      {originalFile ? originalFile.name : "Seret & lepas file PDF atau DOCX di sini"}
                    </p>
                    <p className="text-sm text-zinc-500 mt-1">
                      Maksimal 20 MB · PDF, DOCX
                    </p>
                  </Label>
                  {originalFile && (
                    <Button type="button" variant="ghost" size="sm" className="mt-4" onClick={() => { setOriginalFile(null); setFileError(null); setDocKey((k) => k + 1); }}>
                      Ganti file
                    </Button>
                  )}
                </div>
                {fileError && <p className="text-sm text-red-500">{fileError}</p>}
              </CardContent>
            </Card>
          )}

          {/* Step 2: Signer Info */}
          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Informasi Penandatangan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signerName">Nama Lengkap *</Label>
                  <Input {...register("signerName")} id="signerName" placeholder="Budi Santoso" />
                  {errors.signerName && <p className="text-sm text-red-500">{errors.signerName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signerPosition">Jabatan (Opsional)</Label>
                  <Input {...register("signerPosition")} id="signerPosition" placeholder="Kepala Bidang" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="letterDate">Tanggal Surat *</Label>
                  <Input {...register("letterDate")} id="letterDate" type="date" />
                  {errors.letterDate && <p className="text-sm text-red-500">{errors.letterDate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signingPurpose">Tujuan Penandatanganan *</Label>
                  <Textarea
                    {...register("signingPurpose")}
                    id="signingPurpose"
                    placeholder="Contoh: Persetujuan kerjasama proyek X"
                    rows={3}
                  />
                  {errors.signingPurpose && <p className="text-sm text-red-500">{errors.signingPurpose.message}</p>}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3: Upload Signature (Optional) */}
          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>Upload Tanda Tangan <span className="text-sm font-normal text-zinc-500 ml-2">(Opsional)</span></CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Gambar Tanda Tangan</Label>
                  <p className="text-sm text-zinc-500">Format: PNG, JPG (background transparan disarankan). Kosongkan untuk teks otomatis "Digitally Signed by [Nama]".</p>
                </div>
                <div
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                    signatureFile ? "border-green-500 bg-green-50 dark:bg-green-900/20" : "border-zinc-300 dark:border-zinc-700"
                  )}
                >
                  <input
                    type="file"
                    key={`sig-${sigKey}`}
                    accept="image/png,image/jpeg"
                    className="hidden"
                    id="signature-upload"
                    name="signatureFile"
                    onChange={onSignatureFileChange}
                    disabled={!!signatureFile}
                  />
                  <Label htmlFor="signature-upload" className="cursor-pointer">
                    <PenTool className="mx-auto h-12 w-12 text-zinc-400 mb-4" />
                    <p className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                      {signatureFile ? signatureFile.name : "Seret & lepas gambar tanda tangan di sini (opsional)"}
                    </p>
                    <p className="text-sm text-zinc-500 mt-1">PNG/JPG · Maksimal 1 MB · Transparansi didukung · Bisa dilewati</p>
                  </Label>
                  {signatureFile && (
                    <Button type="button" variant="ghost" size="sm" className="mt-4" onClick={() => { setSignatureFile(null); setSignatureError(null); setSigKey((k) => k + 1); }}>
                      Hapus tanda tangan
                    </Button>
                  )}
                </div>
                {signatureError && <p className="text-sm text-red-500">{signatureError}</p>}
              </CardContent>
            </Card>
          )}

          {/* Step 4: Preview & Atur Posisi */}
          {step === 4 && (
            <Card>
              <CardHeader>
                <CardTitle>Preview &amp; Posisi Tanda Tangan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <SignaturePlacementCanvas
                  file={originalFile}
                  signatureFile={signatureFile}
                  signerName={watch("signerName") || ""}
                  signerPosition={watch("signerPosition")}
                  placement={placement}
                  onChange={setPlacement}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded">
                    <p className="font-medium">Nama: {watch("signerName") || "-"}</p>
                    <p className="font-medium">Jabatan: {watch("signerPosition") || "-"}</p>
                  </div>
                  <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded">
                    <p className="font-medium">Tgl Surat: {watch("letterDate") || "-"}</p>
                    <p className="font-medium text-zinc-500">Tgl TTD: Otomatis saat finalisasi</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 5: Confirm / Success */}
          {step === 5 &&
            (result?.success ? (
              <Card className="border-green-200 dark:border-green-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="h-5 w-5" /> Dokumen Berhasil Ditandatangani
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm text-zinc-500">Nomor Dokumen</p>
                      <p className="font-mono font-semibold mt-1">{result.documentNumber}</p>
                    </div>
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-sm text-zinc-500">Tanggal Tanda Tangan</p>
                      <p className="font-medium mt-1">
                        {result.signedAt ? new Date(result.signedAt).toLocaleString("id-ID") : "-"}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => downloadSignedPdf(result)}
                  >
                    <Download /> Unduh Dokumen PDF
                  </Button>

                  <div className="space-y-2">
                    <Label>Link Verifikasi (tujuan QR Code)</Label>
                    <div className="flex min-w-0 gap-2">
                      <Input readOnly value={result.verifyUrl ?? ""} className="min-w-0 flex-1 font-mono text-xs" />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                        aria-label="Salin link verifikasi"
                        onClick={() => copyText(result.verifyUrl ?? "", "verify")}
                      >
                        {copied === "verify" ? <CheckCircle /> : <Copy />}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Link Pengelolaan (one-time)</Label>
                    <div className="flex min-w-0 gap-2">
                      <Input readOnly value={result.manageUrl ?? ""} className="min-w-0 flex-1 font-mono text-xs" />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0"
                        aria-label="Salin link pengelolaan"
                        onClick={() => copyText(result.manageUrl ?? "", "manage")}
                      >
                        {copied === "manage" ? <CheckCircle /> : <Copy />}
                      </Button>
                    </div>
                    <p className="text-xs text-zinc-500">
                      Simpan link ini dengan aman — hanya link ini yang dapat membatalkan
                      dokumen. Pembatalan tidak dapat dikembalikan.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link href={result.verifyUrl ?? "/verify"}>
                      <Button variant="outline">
                        <ExternalLink /> Buka Halaman Verifikasi
                      </Button>
                    </Link>
                    <Button variant="outline" onClick={handleReset}>
                      Buat Dokumen Baru
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-amber-200 dark:border-amber-800">
                <CardHeader>
                  <CardTitle className="text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Konfirmasi Penandatanganan
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <h4 className="font-medium text-amber-800 dark:text-amber-200 mb-2">Sebelum melanjutkan, pastikan:</h4>
                    <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1 list-disc list-inside">
                      <li>Dokumen yang diunggah sudah benar</li>
                      <li>Informasi penandatangan sudah lengkap dan akurat</li>
                      <li>Gambar tanda tangan sudah jelas dan background transparan</li>
                      <li>Anda menyetujui dokumen ini ditandatangani secara elektronik</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" className="h-5 w-5 shrink-0 rounded border-zinc-300 text-black focus:ring-black" required />
                      <span className="text-sm">Saya menyetujui penandatanganan dokumen ini dan memahami bahwa dokumen tidak dapat diubah setelah ditandatangani.</span>
                    </label>
                  </div>
                </CardContent>
              </Card>
            ))}

          {/* Navigation */}
          <div className="flex justify-between pt-4 border-t border-zinc-200 dark:border-zinc-700">
            <Button type="button" variant="outline" onClick={prev} disabled={step === 1 || !!result?.success}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
            </Button>
            {step < 5 ? (
              <Button type="button" onClick={next}>
                Lanjut <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : result?.success ? (
              <Button type="button" onClick={handleReset}>
                Buat Dokumen Baru <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  "Tandatangani Dokumen"
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
