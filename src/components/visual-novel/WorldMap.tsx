"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Compass,
  Music,
  Music2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

type Props = {
  mapSrc?: string;
  title?: string;
  children?: React.ReactNode;
  className?: string;
  /** Kontrol musik latar, ditampilkan sejajar dengan tombol perbesar/perkecil. */
  audio?: {
    bgmEnabled: boolean;
    toggleBgm: () => void;
  };
  /**
   * Panel yang menempel tepat di bawah kanvas peta (masih di dalam bingkai),
   * dipakai untuk panduan cerita agar tidak menjadi blok terpisah di halaman.
   */
  footer?: React.ReactNode;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;

export default function WorldMap({
  mapSrc = "/game/world-map.png",
  title = "PETA KOTA SYARIAH",
  children,
  className = "",
  audio,
  footer,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // Batas geser mengikuti ruang kosong yang muncul saat peta diperbesar.
  const clampOffset = useCallback((next: { x: number; y: number }, level: number) => {
    const limit = ((level - 1) / 2) * 100;
    return {
      x: Math.min(limit, Math.max(-limit, next.x)),
      y: Math.min(limit, Math.max(-limit, next.y)),
    };
  }, []);

  const updateZoom = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))),
        );
        setOffset((current) => (next === 1 ? { x: 0, y: 0 } : clampOffset(current, next)));
        return next;
      });
    },
    [clampOffset],
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Geser hanya aktif saat peta sudah diperbesar, supaya scroll halaman
    // di ponsel tetap normal ketika peta belum di-zoom.
    if (zoom <= 1) return;
    // Jangan "mencuri" klik dari pin/link lokasi di dalam peta.
    if ((event.target as HTMLElement).closest("a,button")) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    setOffset(
      clampOffset(
        {
          x: drag.originX + ((event.clientX - drag.startX) / rect.width) * 100,
          y: drag.originY + ((event.clientY - drag.startY) / rect.height) * 100,
        },
        zoom,
      ),
    );
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl border-4 border-[#2e2154] bg-[#160f30] shadow-[0_20px_50px_rgba(20,12,40,0.6)] sm:border-8 ${className}`}
    >
      {/* Kanvas peta: rasio dikunci 16:9 agar posisi pin selalu presisi di ponsel. */}
      <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          className={`absolute inset-0 origin-center ${
            isDragging ? "" : "transition-transform duration-300 ease-out"
          } ${zoom > 1 ? "cursor-grab touch-none active:cursor-grabbing" : ""}`}
          style={{
            transform: `translate(${offset.x}%, ${offset.y}%) scale(${zoom})`,
          }}
        >
          <img
            src={mapSrc}
            alt="Peta Kota Syariah Quest"
            draggable={false}
            className="h-full w-full object-cover object-center contrast-[1.04] brightness-[1.03]"
          />

          {/* Ambient atmospheric vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#150d2e]/35 via-transparent to-black/20" />

          {/* Lapisan pin lokasi */}
          {children}
        </div>

        {/* Decorative Golden Corner Ornaments */}
        <div className="pointer-events-none absolute left-1.5 top-1.5 z-30 h-3.5 w-3.5 rounded-tl-lg border-l-2 border-t-2 border-[#ffc94a]/80 sm:left-2 sm:top-2 sm:h-5 sm:w-5" />
        <div className="pointer-events-none absolute right-1.5 top-1.5 z-30 h-3.5 w-3.5 rounded-tr-lg border-r-2 border-t-2 border-[#ffc94a]/80 sm:right-2 sm:top-2 sm:h-5 sm:w-5" />
        <div className="pointer-events-none absolute bottom-1.5 left-1.5 z-30 h-3.5 w-3.5 rounded-bl-lg border-b-2 border-l-2 border-[#ffc94a]/80 sm:bottom-2 sm:left-2 sm:h-5 sm:w-5" />
        <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-30 h-3.5 w-3.5 rounded-br-lg border-b-2 border-r-2 border-[#ffc94a]/80 sm:bottom-2 sm:right-2 sm:h-5 sm:w-5" />

        {/* Judul peta: di ponsel hanya ikon kompas, karena tombol zoom+musik
            di kanan atas sudah memakai sebagian besar lebar kanvas. */}
        <div className="absolute left-2 top-2 z-30 flex items-center gap-1.5 rounded-full border border-[#7858ca]/40 bg-[#1b1236]/90 px-2 py-1 text-[#ffc94a] shadow-lg backdrop-blur-md sm:left-4 sm:top-4 sm:gap-2 sm:px-3.5 sm:py-1.5">
          <Compass className="h-3 w-3 animate-spin-slow text-[#ffc94a] sm:h-4 sm:w-4" />
          <span className="hidden max-w-[38vw] truncate text-[11px] font-black uppercase tracking-widest sm:inline">
            {title}
          </span>
        </div>

        {/* Kontrol peta: perbesar, perkecil, atur ulang, musik */}
        <div className="absolute right-2 top-2 z-30 flex items-center gap-0.5 rounded-xl border border-[#7858ca]/40 bg-[#1b1236]/90 p-1 shadow-lg backdrop-blur-md sm:right-4 sm:top-4 sm:gap-1 sm:rounded-2xl">
          <button
            type="button"
            onClick={() => updateZoom(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Perbesar peta"
            title="Perbesar peta"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => updateZoom(-ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Perkecil peta"
            title="Perkecil peta"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Atur ulang tampilan peta"
            title="Atur ulang tampilan"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white sm:h-8 sm:w-8"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {audio && (
            <>
              <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-purple-500/30" />
              <button
                type="button"
                onClick={audio.toggleBgm}
                aria-pressed={audio.bgmEnabled}
                aria-label={audio.bgmEnabled ? "Matikan musik latar" : "Nyalakan musik latar"}
                title={audio.bgmEnabled ? "Musik latar: aktif" : "Musik latar: mati"}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                  audio.bgmEnabled
                    ? "border-[#ffc94a]/50 bg-[#ffc94a]/15 text-[#ffc94a] hover:bg-[#ffc94a]/25"
                    : "border-purple-900/60 bg-[#141028] text-purple-500/70 hover:text-purple-300"
                }`}
              >
                {audio.bgmEnabled ? (
                  <Music2 className="h-4 w-4" />
                ) : (
                  <Music className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>

        {zoom > 1 && (
          <span className="pointer-events-none absolute bottom-2 left-2 z-30 rounded-full border border-purple-400/40 bg-[#1b1236]/90 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-purple-200 backdrop-blur-md sm:hidden">
            Geser peta
          </span>
        )}
      </div>

      {footer ? (
        <div className="relative border-t-2 border-[#ffc94a]/30 bg-gradient-to-r from-[#221641] via-[#1d1338] to-[#160f2d]">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
