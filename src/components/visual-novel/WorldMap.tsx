"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  Compass,
  Maximize2,
  Minimize2,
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
   * Panel yang menempel di bawah atau melayang di atas peta.
   */
  footer?: React.ReactNode;
  /** Batasi tinggi kanvas agar peta + footer muat dalam satu layar tanpa scroll. */
  fitViewport?: boolean;
  /** Mode tampilan: "framed" (bingkai kartu) atau "fullscreen" (penuh layar). */
  variant?: "framed" | "fullscreen";
  /** Opsional: tombol perluas layar penuh (menutupi sidebar). */
  isExpanded?: boolean;
  onToggleExpand?: () => void;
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
  fitViewport = false,
  variant = "framed",
  isExpanded = false,
  onToggleExpand,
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

  const isFullscreen = variant === "fullscreen";

  return (
    <div
      className={
        isFullscreen
          ? `relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-[#110b24] ${className}`
          : `relative w-full overflow-hidden rounded-3xl border-4 border-[#2e2154] bg-[#160f30] shadow-[0_20px_50px_rgba(20,12,40,0.6)] sm:border-8 ${className}`
      }
    >
      {/* Kanvas peta: di mode fullscreen mengisi seluruh area; rasio 16:9 dijaga agar pin presisi. */}
      <div
        style={isFullscreen ? { containerType: "size" } : undefined}
        className={
          isFullscreen
            ? "relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden select-none"
            : `relative mx-auto aspect-[16/9] w-full overflow-hidden select-none ${
                fitViewport ? "max-w-[min(100%,calc((100dvh-330px)*16/9))] min-w-[260px]" : ""
              }`
        }
      >
        {isFullscreen && (
          <img
            src={mapSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
          />
        )}

        <div
          className={
            isFullscreen
              ? "relative aspect-[16/9] h-[min(100cqh,calc(100cqw*9/16))] w-[min(100cqw,calc(100cqh*16/9))] shrink-0"
              : "absolute inset-0"
          }
        >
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
        </div>

        {/* Decorative Golden Corner Ornaments */}
        {!isFullscreen && (
          <>
            <div className="pointer-events-none absolute left-1.5 top-1.5 z-30 h-3.5 w-3.5 rounded-tl-lg border-l-2 border-t-2 border-[#ffc94a]/80 sm:left-2 sm:top-2 sm:h-5 sm:w-5" />
            <div className="pointer-events-none absolute right-1.5 top-1.5 z-30 h-3.5 w-3.5 rounded-tr-lg border-r-2 border-t-2 border-[#ffc94a]/80 sm:right-2 sm:top-2 sm:h-5 sm:w-5" />
            <div className="pointer-events-none absolute bottom-1.5 left-1.5 z-30 h-3.5 w-3.5 rounded-bl-lg border-b-2 border-l-2 border-[#ffc94a]/80 sm:bottom-2 sm:left-2 sm:h-5 sm:w-5" />
            <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-30 h-3.5 w-3.5 rounded-br-lg border-b-2 border-r-2 border-[#ffc94a]/80 sm:bottom-2 sm:right-2 sm:h-5 sm:w-5" />
          </>
        )}

        {/* Judul peta (mode framed saja — mode fullscreen memakai HUD header halaman) */}
        {!isFullscreen && (
          <div className="absolute left-2 top-2 z-30 flex items-center gap-1.5 rounded-full border border-[#7858ca]/40 bg-[#1b1236]/90 px-2 py-1 text-[#ffc94a] shadow-lg backdrop-blur-md sm:left-4 sm:top-4 sm:gap-2 sm:px-3.5 sm:py-1.5">
            <Compass className="h-3 w-3 animate-spin-slow text-[#ffc94a] sm:h-4 sm:w-4" />
            <span className="hidden max-w-[38vw] truncate text-[11px] font-black uppercase tracking-widest sm:inline">
              {title}
            </span>
          </div>
        )}

        {/* Kontrol peta: perbesar, perkecil, atur ulang, musik, perluas */}
        <div
          className={`absolute right-2 z-30 flex items-center gap-0.5 rounded-xl border border-[#7858ca]/40 bg-[#1b1236]/90 p-1 shadow-lg backdrop-blur-md sm:right-3 sm:gap-1 sm:rounded-2xl ${
            isFullscreen ? "top-2 sm:top-3 [@media(max-height:540px)]:p-0.5" : "top-2 sm:top-4"
          }`}
        >
          <button
            type="button"
            onClick={() => updateZoom(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Perbesar peta"
            title="Perbesar peta"
            className="flex h-7 w-7 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
          >
            <ZoomIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            onClick={() => updateZoom(-ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Perkecil peta"
            title="Perkecil peta"
            className="flex h-7 w-7 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
          >
            <ZoomOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Atur ulang tampilan peta"
            title="Atur ulang tampilan"
            className="flex h-7 w-7 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-white sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {audio && (
            <>
              <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-purple-500/30 sm:h-5" />
              <button
                type="button"
                onClick={audio.toggleBgm}
                aria-pressed={audio.bgmEnabled}
                aria-label={audio.bgmEnabled ? "Matikan musik latar" : "Nyalakan musik latar"}
                title={audio.bgmEnabled ? "Musik latar: aktif" : "Musik latar: mati"}
                className={`flex h-7 w-7 items-center justify-center rounded-xl border transition sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6 ${
                  audio.bgmEnabled
                    ? "border-[#ffc94a]/50 bg-[#ffc94a]/15 text-[#ffc94a] hover:bg-[#ffc94a]/25"
                    : "border-purple-900/60 bg-[#141028] text-purple-500/70 hover:text-purple-300"
                }`}
              >
                {audio.bgmEnabled ? (
                  <Music2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <Music className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                )}
              </button>
            </>
          )}

          {onToggleExpand && (
            <>
              <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-purple-500/30 sm:h-5" />
              <button
                type="button"
                onClick={onToggleExpand}
                aria-label={isExpanded ? "Keluar layar penuh" : "Perluas peta penuh layar"}
                title={isExpanded ? "Keluar layar penuh (Esc)" : "Perluas peta penuh layar"}
                className="flex h-7 w-7 items-center justify-center rounded-xl text-purple-200 transition hover:bg-[#7858ca]/40 hover:text-[#ffc94a] sm:h-8 sm:w-8 [@media(max-height:540px)]:h-6 [@media(max-height:540px)]:w-6"
              >
                {isExpanded ? (
                  <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
        <div
          className={
            isFullscreen
              ? "relative z-20 shrink-0 border-t border-[#ffc94a]/25 bg-gradient-to-r from-[#20143d] via-[#1b1235] to-[#150d2a]"
              : "relative border-t-2 border-[#ffc94a]/30 bg-gradient-to-r from-[#221641] via-[#1d1338] to-[#160f2d]"
          }
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}
