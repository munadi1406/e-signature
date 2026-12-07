"use client";

import { CheckCircle2, Hash } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium">{value}</p>
    </div>
  );
}

/**
 * Static (non-3D) version of the hero verification card.
 * Used as loading placeholder and as fallback when WebGL is unavailable.
 */
export function HeroCardStatic({ qrUrl }: { qrUrl: string }) {
  return (
    <Card className="rounded-2xl border-border/60 shadow-lg shadow-zinc-950/5 dark:shadow-none">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            VALID
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            QR-202612-0417
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="shrink-0 rounded-xl bg-white p-2.5 ring-1 ring-zinc-200">
            <img
              src={qrUrl}
              alt="QR code contoh menuju halaman verifikasi"
              className="h-28 w-28"
            />
          </div>
          <div className="flex-1 space-y-2.5">
            <MetaRow label="Penandatangan" value="Dewi Lestari" />
            <MetaRow label="Tanggal" value="7 Des 2026" />
            <MetaRow label="Tujuan" value="Pemberitahuan" />
          </div>
        </div>
        <div className="space-y-1.5 rounded-lg bg-zinc-50 p-3 ring-1 ring-zinc-100 dark:bg-zinc-900/40 dark:ring-zinc-800">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Hash className="h-3 w-3" />
            Integritas SHA-256
          </div>
          <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            9dc8ed57f2554ddf…4254ccfdd58d4ed
          </p>
          <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            ed4a74b1d2805716…46c0a8eb9197b60
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
