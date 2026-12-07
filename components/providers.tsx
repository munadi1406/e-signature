"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

const Toaster = dynamic(
  () => import("sonner").then((mod) => mod.Toaster),
  { ssr: false, loading: () => null }
);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Suspense fallback={null}>
        <Toaster position="top-right" />
      </Suspense>
    </>
  );
}
