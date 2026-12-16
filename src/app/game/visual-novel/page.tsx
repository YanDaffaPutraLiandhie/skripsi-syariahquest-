"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

/**
 * /game/visual-novel?modul=N
 * Halaman perantara yang langsung meneruskan ke /game?modul=N
 * sehingga world map bisa link ke URL yang lebih deskriptif.
 */
function VisualNovelRedirect() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const modulParam = searchParams.get("modul");

  useEffect(() => {
    if (modulParam) {
      router.replace(`/game?modul=${modulParam}`);
    } else {
      router.replace("/game");
    }
  }, [modulParam, router]);

  return (
    <div className="flex h-dvh items-center justify-center overflow-hidden bg-[#140e28] text-white">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500/30 border-t-[#ffc94a]" />
      <span className="ml-3 font-bold text-sm">Memuat Visual Novel...</span>
    </div>
  );
}

export default function VisualNovelPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center overflow-hidden bg-[#140e28] text-white">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500/30 border-t-[#ffc94a]" />
          <span className="ml-3 font-bold text-sm">Memuat Visual Novel...</span>
        </div>
      }
    >
      <VisualNovelRedirect />
    </Suspense>
  );
}

