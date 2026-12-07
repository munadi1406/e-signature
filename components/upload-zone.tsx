"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  inputId: string;
  inputName?: string;
  /** `accept` attribute of the hidden input, e.g. ".pdf,.docx" */
  accept: string;
  /** Lowercase extensions (no dot) that are accepted */
  extensions: string[];
  maxBytes: number;
  /** Error shown when a dropped/picked file has a wrong type */
  typeHint: string;
  /** Error shown when a dropped/picked file is too big */
  sizeHint: string;
  file: File | null;
  onFile: (file: File) => void;
  onRemove: () => void;
  removeLabel: string;
  /** Shown when no file is selected */
  title: string;
  /** Shown under the title when no file is selected */
  hint: string;
  /** Icon node without color classes; the zone colors it by state */
  icon: ReactNode;
  /** Error forwarded from the parent (e.g. "file required" on submit) */
  error?: string | null;
}

/**
 * Click-to-browse + drag & drop upload zone.
 * Validation (extension, size) runs on pick and on drop; the first
 * dropped file is used.
 */
export function UploadZone({
  inputId,
  inputName,
  accept,
  extensions,
  maxBytes,
  typeHint,
  sizeHint,
  file,
  onFile,
  onRemove,
  removeLabel,
  title,
  hint,
  icon,
  error,
}: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const depth = useRef(0);

  const validate = (f: File): string | null => {
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extensions.includes(ext)) return typeHint;
    if (f.size > maxBytes) return sizeHint;
    return null;
  };

  const take = (f: File | null | undefined) => {
    if (!f) return;
    const err = validate(f);
    setDropError(err);
    if (err) return;
    onFile(f);
  };

  const isFileDrag = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types).includes("Files");

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current += 1;
          if (isFileDrag(e)) setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          depth.current -= 1;
          if (depth.current <= 0) {
            depth.current = 0;
            setDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setDragging(false);
          take(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "block cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-all sm:p-8",
          file
            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
            : dragging
              ? "scale-[0.995] border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30"
              : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500",
          dropError && "border-red-400"
        )}
      >
        <input
          type="file"
          accept={accept}
          name={inputName}
          id={inputId}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) take(f);
            e.target.value = "";
          }}
        />
        <div
          className={cn(
            "mx-auto mb-4 transition-colors",
            file || dragging ? "text-emerald-500" : "text-zinc-400"
          )}
        >
          {icon}
        </div>
        <p className="text-base font-medium text-zinc-900 dark:text-zinc-100 sm:text-lg">
          {file ? file.name : title}
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : hint}
        </p>
        {file && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-4"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
              setDropError(null);
            }}
          >
            {removeLabel}
          </Button>
        )}
      </label>
      {(dropError || error) && (
        <p className="text-sm text-red-500">{dropError ?? error}</p>
      )}
    </div>
  );
}
