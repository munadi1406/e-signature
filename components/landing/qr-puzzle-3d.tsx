"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Hash, RotateCw, Shuffle } from "lucide-react";
import { cn } from "@/lib/utils";

interface QrPuzzle3DProps {
  /** Square boolean matrix generated on the server from a real QR code. */
  matrix: boolean[][];
}

interface PuzzleCell {
  r: number;
  c: number;
  isFinderCenter: boolean;
  scatterX: number;
  scatterY: number;
  scatterZ: number;
  scatterRotZ: number;
  scatterRotX: number;
  scatterRotY: number;
  scatterScale: number;
  delayMs: number;
  depthPx: number;
}

/** Deterministic pseudo-random helper so SSR and client match cleanly. */
function seeded(r: number, c: number, salt: number): number {
  const n = Math.sin(r * 12.9898 + c * 78.233 + salt * 43.123) * 43758.5453;
  return n - Math.floor(n);
}

export function QrPuzzle3D({ matrix }: QrPuzzle3DProps) {
  const size = matrix.length;
  // Start scattered so the puzzle visibly builds itself on page load.
  const [scattered, setScattered] = useState(true);
  const [cycleSeed, setCycleSeed] = useState(0);
  const [tilt, setTilt] = useState({ rx: 14, ry: -16 });
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const raf1 = window.requestAnimationFrame(() => {
      const raf2 = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => setScattered(false), 180);
      });
      return () => window.cancelAnimationFrame(raf2);
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // Continuous scatter -> rebuild loop with a fresh abstract pattern each cycle.
  useEffect(() => {
    if (hovered) return;

    let rebuildTimer: number | undefined;
    const cycle = window.setInterval(() => {
      setCycleSeed((s) => s + 1);
      setScattered(true);
      rebuildTimer = window.setTimeout(() => {
        setScattered(false);
      }, 1450);
    }, 4800);

    return () => {
      window.clearInterval(cycle);
      if (rebuildTimer) window.clearTimeout(rebuildTimer);
    };
  }, [hovered]);

  const cells = useMemo<PuzzleCell[]>(() => {
    const out: PuzzleCell[] = [];
    const s = cycleSeed * 19;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!matrix[r][c]) continue;

        // Highlight the 3x3 centers of the three QR finder patterns.
        const inTopLeft = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const inTopRight = r >= 2 && r <= 4 && c >= size - 5 && c <= size - 3;
        const inBottomLeft = r >= size - 5 && r <= size - 3 && c >= 2 && c <= 4;
        const isFinderCenter = inTopLeft || inTopRight || inBottomLeft;

        // Abstract, non-uniform 3D swirl + radial scatter that changes every cycleSeed.
        const nx = (c / (size - 1) - 0.5) * 2;
        const ny = (r / (size - 1) - 0.5) * 2;
        const rand1 = seeded(r, c, 1 + s);
        const rand2 = seeded(r, c, 2 + s);
        const rand3 = seeded(r, c, 3 + s);
        const rand4 = seeded(r, c, 4 + s);
        const angle = rand1 * Math.PI * 2;
        const burst = 14 + rand2 * 26;

        out.push({
          r,
          c,
          isFinderCenter,
          scatterX: Math.round(Math.cos(angle) * burst + nx * (rand3 - 0.2) * 18),
          scatterY: Math.round(Math.sin(angle) * burst + ny * (rand4 - 0.2) * 18),
          scatterZ: Math.round(14 + rand3 * 46),
          scatterRotZ: Math.round((rand1 - 0.5) * 160),
          scatterRotX: Math.round((rand2 - 0.5) * 90),
          scatterRotY: Math.round((rand4 - 0.5) * 90),
          scatterScale: Number((0.72 + rand3 * 0.45).toFixed(2)),
          delayMs: Math.round(rand4 * 520 + ((r + c) / (size * 2)) * 320),
          depthPx: isFinderCenter ? 14 : 6 + Math.round(rand3 * 6),
        });
      }
    }
    return out;
  }, [matrix, size, cycleSeed]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -y * 26 + 8,
      ry: x * 28 - 8,
    });
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setTilt({ rx: 14, ry: -16 });
  };

  const toggleScatter = () => {
    setScattered((prev) => {
      if (!prev) setCycleSeed((s) => s + 1);
      return !prev;
    });
  };

  return (
    <div className="w-full max-w-sm mx-auto select-none">
      {/* Interactive 3D Stage */}
      <div
        onPointerMove={handlePointerMove}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={handlePointerLeave}
        onClick={toggleScatter}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleScatter();
          }
        }}
        aria-label={
          scattered
            ? "Susun kembali puzzle QR Code 3D"
            : "Pecah puzzle QR Code 3D"
        }
        className="relative overflow-hidden cursor-pointer rounded-2xl border border-border/70 bg-gradient-to-b from-white to-zinc-100/80 dark:from-zinc-900 dark:to-zinc-950 p-5 sm:p-6 shadow-xl shadow-zinc-950/5 dark:shadow-none"
        style={{ perspective: "1000px" }}
      >
        {/* Top Status Header */}
        <div className="flex items-center justify-between mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {scattered ? "PUZZLE TERPECAH" : "QR TERVERIFIKASI"}
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            QR-202612-0417
          </span>
        </div>

        {/* 3D Rotated QR Board */}
        <div className="py-3 flex items-center justify-center">
          <div
            className="relative w-56 h-56 sm:w-64 sm:h-64 transition-transform duration-300 ease-out"
            style={{
              transformStyle: "preserve-3d",
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            {/* Base plate */}
            <div
              className={cn(
                "absolute inset-0 rounded-2xl border bg-white dark:bg-zinc-950 transition-all duration-500",
                hovered
                  ? "border-emerald-500/40 shadow-2xl shadow-emerald-950/10"
                  : "border-zinc-200 dark:border-zinc-800 shadow-lg"
              )}
              style={{
                transform: "translateZ(-6px)",
              }}
            />

            {/* 3D QR Puzzle Tiles */}
            <div
              className="relative w-full h-full p-3.5"
              style={{ transformStyle: "preserve-3d" }}
            >
              <div
                className="relative w-full h-full grid"
                style={{
                  gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
                  transformStyle: "preserve-3d",
                }}
              >
                {cells.map((cell) => {
                  const tx = scattered ? cell.scatterX : 0;
                  const ty = scattered ? cell.scatterY : 0;
                  const tz = scattered
                    ? cell.scatterZ
                    : hovered
                    ? cell.depthPx + 3
                    : cell.depthPx;
                  const rotZ = scattered ? cell.scatterRotZ : 0;
                  const rotX = scattered ? cell.scatterRotX : 0;
                  const rotY = scattered ? cell.scatterRotY : 0;
                  const scale = scattered ? cell.scatterScale : 1;

                  return (
                    <div
                      key={`${cell.r}-${cell.c}`}
                      style={{
                        gridRowStart: cell.r + 1,
                        gridColumnStart: cell.c + 1,
                        transitionDelay: `${cell.delayMs}ms`,
                        transform: `translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${scale})`,
                      }}
                      className={cn(
                        "w-full h-full rounded-[1.5px] will-change-transform transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
                        cell.isFinderCenter
                          ? "bg-emerald-600 dark:bg-emerald-500"
                          : "bg-zinc-900 dark:bg-zinc-100"
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata + Puzzle Controls */}
        <div className="mt-4 pt-3.5 border-t border-border/60 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Hash className="h-3 w-3 shrink-0" />
              <span className="truncate font-mono">
                9dc8ed57…4254ccfdd58d4ed
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground shrink-0">
            {scattered ? (
              <>
                <RotateCw className="h-3 w-3" /> Susun
              </>
            ) : (
              <>
                <Shuffle className="h-3 w-3" /> Acak 3D
              </>
            )}
          </span>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Gerakkan kursor untuk memutar 3D · Klik kartu untuk memecah &amp; menyusun puzzle QR
      </p>
    </div>
  );
}
