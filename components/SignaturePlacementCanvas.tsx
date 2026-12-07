"use client";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Move, QrCode, FileSignature, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StampMode, StampPlacement } from "@/lib/types";

interface SignaturePlacementCanvasProps {
  file: File | null;
  signatureFile: File | null;
  signerName: string;
  signerPosition?: string;
  placement: StampPlacement;
  onChange: (next: StampPlacement) => void;
}

const DEFAULT_A4 = { width: 595.28, height: 841.89 };

function clamp(val: number, min: number, max: number) {
  return Math.min(Math.max(val, min), max);
}

/**
 * Compute default wRatio & hRatio for a given page aspect ratio and stamp mode.
 * Kept in sync with the server-side renderer in `app/actions/sign-document.ts`.
 */
export function getDefaultBoxRatios(
  mode: StampMode,
  pageWidth: number,
  pageHeight: number
): { wRatio: number; hRatio: number } {
  if (mode === "qr_only") {
    // ~85pt square on A4
    const sizePt = Math.min(85, pageWidth * 0.25, pageHeight * 0.25);
    return {
      wRatio: sizePt / pageWidth,
      hRatio: sizePt / pageHeight,
    };
  }
  // qr_with_details: ~260x88pt on A4
  const wPt = Math.min(265, pageWidth * 0.52);
  const hPt = wPt / 3.0;
  return {
    wRatio: wPt / pageWidth,
    hRatio: hPt / pageHeight,
  };
}

export function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "QR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const QR_COLOR_PRESETS = [
  { label: "Hitam", value: "#000000" },
  { label: "Navy", value: "#0F172A" },
  { label: "Biru", value: "#1D4ED8" },
  { label: "Zamrud", value: "#047857" },
  { label: "Marun", value: "#991B1B" },
];

export function SignaturePlacementCanvas({
  file,
  signatureFile,
  signerName,
  signerPosition,
  placement,
  onChange,
}: SignaturePlacementCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [numPages, setNumPages] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_A4);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [sampleTime] = useState(() =>
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Makassar",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date())
  );

  const isPdf = Boolean(
    file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"))
  );

  // Generate sample QR preview image whenever color or error correction changes.
  useEffect(() => {
    let active = true;
    QRCode.toDataURL("https://qrsign.example/verify/preview", {
      width: 240,
      margin: 1,
      errorCorrectionLevel: placement.showInitials ? "H" : "M",
      color: { dark: placement.qrColor || "#000000", light: "#00000000" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [placement.qrColor, placement.showInitials]);

  // Object URL for optional signature image.
  useEffect(() => {
    if (!signatureFile) {
      setSigDataUrl(null);
      return;
    }
    const url = URL.createObjectURL(signatureFile);
    setSigDataUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [signatureFile]);

  // Render the selected PDF page onto the canvas.
  useEffect(() => {
    if (!file || !isPdf) {
      setNumPages(1);
      setPageSize(DEFAULT_A4);
      setPdfError(null);
      return;
    }

    let cancelled = false;
    let renderTask: { cancel?: () => void } | null = null;

    async function renderPdf() {
      setLoadingPdf(true);
      setPdfError(null);
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const buffer = await file!.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
        if (cancelled) return;

        setNumPages(doc.numPages);
        const safeIndex = clamp(placement.pageIndex, 0, doc.numPages - 1);
        if (safeIndex !== placement.pageIndex) {
          onChange({ ...placement, pageIndex: safeIndex });
        }

        const page = await doc.getPage(safeIndex + 1);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setPageSize({ width: baseViewport.width, height: baseViewport.height });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const renderScale = 1.5 * dpr;
        const viewport = page.getViewport({ scale: renderScale });

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const task = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        renderTask = task;
        await task.promise;
      } catch (err) {
        if (!cancelled) {
          console.error("PDF preview render error:", err);
          setPdfError("Gagal merender preview PDF. Posisi tetap dapat diatur.");
        }
      } finally {
        if (!cancelled) setLoadingPdf(false);
      }
    }

    renderPdf();

    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
    // Re-render when file or pageIndex changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, isPdf, placement.pageIndex]);

  // Drag & resize interaction state.
  const interactionRef = useRef<{
    type: "drag" | "resize";
    startX: number;
    startY: number;
    startPlacement: StampPlacement;
    rectW: number;
    rectH: number;
  } | null>(null);

  const handleBoxPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    type: "drag" | "resize"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    interactionRef.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      startPlacement: placement,
      rectW: rect.width,
      rectH: rect.height,
    };
  };

  const handleBoxPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = interactionRef.current;
    if (!state) return;

    const dxRatio = (e.clientX - state.startX) / state.rectW;
    const dyRatio = (e.clientY - state.startY) / state.rectH;
    const s = state.startPlacement;

    if (state.type === "drag") {
      const nextX = clamp(s.xRatio + dxRatio, 0, Math.max(0, 1 - s.wRatio));
      const nextY = clamp(s.yRatio + dyRatio, 0, Math.max(0, 1 - s.hRatio));
      onChange({ ...s, xRatio: nextX, yRatio: nextY });
    } else {
      // Aspect-locked resize from bottom-right corner.
      const aspect = (s.wRatio * state.rectW) / (s.hRatio * state.rectH);
      const minW = s.mode === "qr_only" ? 56 / state.rectW : 160 / state.rectW;
      const maxWByRight = 1 - s.xRatio;
      const maxHByBottom = 1 - s.yRatio;
      const maxWByBottom = (maxHByBottom * state.rectH * aspect) / state.rectW;
      const maxW = Math.max(minW, Math.min(maxWByRight, maxWByBottom));

      const nextW = clamp(s.wRatio + dxRatio, minW, maxW);
      const nextH = (nextW * state.rectW) / (aspect * state.rectH);
      onChange({ ...s, wRatio: nextW, hRatio: nextH });
    }
  };

  const handleBoxPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (interactionRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      interactionRef.current = null;
    }
  };

  const switchMode = (mode: StampMode) => {
    if (mode === placement.mode) return;
    const { wRatio, hRatio } = getDefaultBoxRatios(mode, pageSize.width, pageSize.height);
    const xRatio = clamp(placement.xRatio, 0, Math.max(0, 1 - wRatio));
    const yRatio = clamp(placement.yRatio, 0, Math.max(0, 1 - hRatio));
    onChange({ ...placement, mode, xRatio, yRatio, wRatio, hRatio });
  };

  const resetPosition = () => {
    const { wRatio, hRatio } = getDefaultBoxRatios(
      placement.mode,
      pageSize.width,
      pageSize.height
    );
    onChange({
      ...placement,
      xRatio: Math.max(0, 1 - wRatio - 0.06),
      yRatio: Math.max(0, 1 - hRatio - 0.06),
      wRatio,
      hRatio,
    });
  };

  const snapToCorner = (preset: "bottom-left" | "bottom-center" | "bottom-right" | "top-right") => {
    const pad = 0.05;
    let xRatio = placement.xRatio;
    let yRatio = placement.yRatio;
    if (preset === "bottom-left") {
      xRatio = pad;
      yRatio = Math.max(0, 1 - placement.hRatio - pad);
    } else if (preset === "bottom-center") {
      xRatio = Math.max(0, (1 - placement.wRatio) / 2);
      yRatio = Math.max(0, 1 - placement.hRatio - pad);
    } else if (preset === "bottom-right") {
      xRatio = Math.max(0, 1 - placement.wRatio - pad);
      yRatio = Math.max(0, 1 - placement.hRatio - pad);
    } else if (preset === "top-right") {
      xRatio = Math.max(0, 1 - placement.wRatio - pad);
      yRatio = pad;
    }
    onChange({ ...placement, xRatio, yRatio });
  };

  const resolvedInitials = (placement.qrInitials?.trim() || deriveInitials(signerName)).slice(0, 3).toUpperCase();

  const changePage = (delta: number) => {
    const nextIdx = clamp(placement.pageIndex + delta, 0, numPages - 1);
    if (nextIdx !== placement.pageIndex) {
      onChange({ ...placement, pageIndex: nextIdx });
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode selection: QR Code only vs QR Code + Detail */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => switchMode("qr_with_details")}
          className={cn(
            "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
            placement.mode === "qr_with_details"
              ? "border-black bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black"
              : "border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          )}
        >
          <FileSignature className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">QR Code + Detail</p>
            <p
              className={cn(
                "text-xs mt-0.5",
                placement.mode === "qr_with_details"
                  ? "text-zinc-300 dark:text-zinc-600"
                  : "text-zinc-500"
              )}
            >
              Menampilkan QR Code beserta nama, jabatan, dan tanggal tanda tangan.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchMode("qr_only")}
          className={cn(
            "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
            placement.mode === "qr_only"
              ? "border-black bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black"
              : "border-zinc-200 bg-white hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          )}
        >
          <QrCode className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">QR Code Saja</p>
            <p
              className={cn(
                "text-xs mt-0.5",
                placement.mode === "qr_only"
                  ? "text-zinc-300 dark:text-zinc-600"
                  : "text-zinc-500"
              )}
            >
              Hanya menempelkan QR Code verifikasi tanpa teks detail di sampingnya.
            </p>
          </div>
        </button>
      </div>

      {/* QR customization: Color & Center Initials */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Warna QR Code
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {QR_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                title={preset.label}
                aria-label={`Pilih warna ${preset.label}`}
                onClick={() => onChange({ ...placement, qrColor: preset.value })}
                style={{ backgroundColor: preset.value }}
                className={cn(
                  "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
                  placement.qrColor.toLowerCase() === preset.value.toLowerCase()
                    ? "border-blue-500 ring-2 ring-blue-500/30 scale-110"
                    : "border-zinc-300 dark:border-zinc-600"
                )}
              />
            ))}
            <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 cursor-pointer ml-1">
              <input
                type="color"
                value={placement.qrColor}
                onChange={(e) => onChange({ ...placement, qrColor: e.target.value })}
                className="h-6 w-7 cursor-pointer rounded border border-zinc-300 bg-transparent p-0"
                aria-label="Pilih warna kustom"
              />
              <span>Kustom</span>
            </label>
          </div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={placement.showInitials}
              onChange={(e) => onChange({ ...placement, showInitials: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-300 text-black focus:ring-black"
            />
            Tampilkan inisial di tengah QR Code
          </label>
          {placement.showInitials && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={3}
                value={placement.qrInitials ?? ""}
                placeholder={deriveInitials(signerName)}
                onChange={(e) =>
                  onChange({ ...placement, qrInitials: e.target.value.toUpperCase() })
                }
                className="h-8 w-24 rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-2 text-xs font-bold uppercase tracking-wider"
                aria-label="Inisial di tengah QR Code"
              />
              <span className="text-[11px] text-zinc-500">
                Maks 3 huruf (otomatis: {deriveInitials(signerName)})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Page navigation & quick position presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100/70 dark:bg-zinc-900 px-3 py-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => changePage(-1)}
            disabled={placement.pageIndex <= 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Halaman {placement.pageIndex + 1} dari {numPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => changePage(1)}
            disabled={placement.pageIndex >= numPages - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snapToCorner("bottom-left")}>
            Kiri Bawah
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snapToCorner("bottom-center")}>
            Tengah Bawah
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snapToCorner("bottom-right")}>
            Kanan Bawah
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => snapToCorner("top-right")}>
            Kanan Atas
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={resetPosition}>
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {/* Interactive PDF Canvas + Draggable Stamp Overlay */}
      <div className="w-full overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-200 dark:bg-zinc-800 p-2 sm:p-4 flex justify-center">
        <div
          ref={containerRef}
          className="relative w-full max-w-[640px] bg-white shadow-md select-none overflow-hidden"
          style={{ aspectRatio: `${pageSize.width} / ${pageSize.height}` }}
        >
          {isPdf ? (
            <canvas ref={canvasRef} className="block w-full h-full" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-zinc-400">
              <p className="text-sm font-medium text-zinc-600">
                Preview Halaman Dokumen (A4)
              </p>
              <p className="text-xs mt-1 max-w-xs">
                File DOCX akan dikonversi menjadi PDF saat finalisasi. Geser kotak tanda tangan ke posisi yang diinginkan.
              </p>
            </div>
          )}

          {loadingPdf && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs text-zinc-600">
              Memuat halaman PDF...
            </div>
          )}

          {pdfError && (
            <div className="absolute inset-x-0 top-2 mx-auto w-fit rounded bg-amber-100 px-3 py-1 text-xs text-amber-800">
              {pdfError}
            </div>
          )}

          {/* Draggable & Resizable Stamp Box */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Geser posisi tanda tangan dan QR Code"
            onPointerDown={(e) => handleBoxPointerDown(e, "drag")}
            onPointerMove={handleBoxPointerMove}
            onPointerUp={handleBoxPointerUp}
            onPointerCancel={handleBoxPointerUp}
            style={{
              left: `${placement.xRatio * 100}%`,
              top: `${placement.yRatio * 100}%`,
              width: `${placement.wRatio * 100}%`,
              height: `${placement.hRatio * 100}%`,
            }}
            className="absolute touch-none cursor-grab active:cursor-grabbing rounded border-2 border-dashed border-blue-600/80 bg-transparent hover:border-blue-600 transition-colors flex items-center justify-between p-1"
          >
            {/* Drag badge */}
            <span className="pointer-events-none absolute -top-5 left-0 inline-flex items-center gap-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-medium text-white shadow">
              <Move className="h-2.5 w-2.5" /> Geser
            </span>

            {placement.mode === "qr_only" ? (
              <div className="relative w-full h-full flex items-center justify-center">
                {qrDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt="Preview QR Code"
                    className="w-full h-full object-contain pointer-events-none"
                  />
                )}
                {placement.showInitials && (
                  <div
                    style={{
                      color: placement.qrColor,
                      borderColor: placement.qrColor,
                    }}
                    className="pointer-events-none absolute flex h-[28%] w-[28%] items-center justify-center rounded-full border-[1.5px] bg-white font-bold leading-none shadow-xs text-[9px] sm:text-[11px]"
                  >
                    {resolvedInitials}
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-between gap-2 overflow-hidden">
                {/* Left: Signature image or text details */}
                <div className="flex-1 min-w-0 flex flex-col justify-center overflow-hidden text-left leading-tight">
                  {sigDataUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sigDataUrl}
                        alt="Tanda tangan"
                        className="max-h-[55%] w-auto object-contain object-left pointer-events-none"
                      />
                      <div className="border-t border-zinc-400 mt-0.5 pt-0.5">
                        <p className="text-[10px] font-bold text-zinc-900 truncate">
                          {signerName || "Nama Penandatangan"}
                        </p>
                        {signerPosition && (
                          <p className="text-[8px] text-zinc-600 truncate">
                            {signerPosition}
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-[9px] sm:text-[10px] font-bold text-zinc-900 truncate">
                        Digitally signed by {signerName || "Nama"}
                      </p>
                      <p className="text-[8px] sm:text-[9px] text-zinc-700 truncate">
                        {signerPosition ? `Jabatan: ${signerPosition}` : "Tanda tangan elektronik QR Sign"}
                      </p>
                      <p className="text-[8px] text-zinc-500 truncate mt-0.5">
                        {sampleTime}
                      </p>
                    </>
                  )}
                </div>

                {/* Right: QR Code */}
                <div className="relative h-full aspect-square shrink-0 flex items-center justify-center">
                  {qrDataUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt="Preview QR Code"
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  )}
                  {placement.showInitials && (
                    <div
                      style={{
                        color: placement.qrColor,
                        borderColor: placement.qrColor,
                      }}
                      className="pointer-events-none absolute flex h-[28%] w-[28%] items-center justify-center rounded-full border-[1.5px] bg-white font-bold leading-none shadow-xs text-[8px] sm:text-[9px]"
                    >
                      {resolvedInitials}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom-right resize handle */}
            <div
              role="slider"
              aria-label="Ubah ukuran kotak"
              aria-valuenow={Math.round(placement.wRatio * 100)}
              onPointerDown={(e) => handleBoxPointerDown(e, "resize")}
              onPointerMove={handleBoxPointerMove}
              onPointerUp={handleBoxPointerUp}
              onPointerCancel={handleBoxPointerUp}
              className="absolute -bottom-1.5 -right-1.5 h-5 w-5 sm:h-3.5 sm:w-3.5 rounded-sm border border-white bg-blue-600 cursor-nwse-resize shadow"
            />
          </div>
        </div>
      </div>

      <p className="text-xs text-zinc-500">
        Seret kotak biru ke posisi mana saja di halaman, atau tarik sudut kanan bawah untuk mengubah ukuran. QR asli &amp; waktu server dibuat saat finalisasi.
      </p>
    </div>
  );
}
