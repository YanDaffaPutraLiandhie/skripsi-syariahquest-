"use client";

import React from "react";
import { Play, RotateCcw, MapPin, BookOpen, Music2, Volume2, VolumeX, Music, Keyboard } from "lucide-react";

type Props = {
  open: boolean;
  chapterLabel?: string;
  missionLabel?: string;
  progress?: { current: number; total: number };
  bestCombo?: number;
  lives?: number;
  maxLives?: number;
  showLives?: boolean;
  showCombo?: boolean;
  keyboardHint?: string;
  onResume: () => void;
  onRestart?: () => void;
  onExit?: () => void;
  exitLabel?: string;
  onOpenMateri?: () => void;
  audio?: {
    bgmEnabled: boolean;
    sfxEnabled: boolean;
    toggleBgm: () => void;
    toggleSfx: () => void;
  };
};

export default function PauseMenu({
  open,
  chapterLabel,
  missionLabel,
  progress,
  bestCombo = 0,
  lives = 3,
  maxLives = 3,
  showLives = true,
  showCombo = true,
  keyboardHint = "Esc jeda · 1–4 pilih jawaban · Enter lanjut",
  onResume,
  onRestart,
  onExit,
  exitLabel = "Keluar ke Peta Kota",
  onOpenMateri,
  audio,
}: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu jeda permainan"
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-[#0a0616]/85 p-4 backdrop-blur-md"
    >
      <div className="animate-panel-in relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#ffc94a]/40 bg-gradient-to-b from-[#241a46] via-[#1b1338] to-[#150f2c] shadow-[0_25px_70px_rgba(0,0,0,0.7)]">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-[#ffc94a]/20 blur-3xl" />

        <div className="relative border-b border-purple-500/30 px-5 py-4 text-center">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-purple-300/80">Permainan Dijeda</span>
          <h2 className="mt-1 text-xl font-black text-white">{chapterLabel || "Syariah Quest"}</h2>
          {missionLabel && (
            <p className="mt-1 text-xs font-semibold text-purple-200/80">{missionLabel}</p>
          )}
        </div>

        <div className={`relative grid gap-2 px-5 py-4 ${showLives && showCombo ? "grid-cols-3" : showLives || showCombo ? "grid-cols-2" : "grid-cols-1"}`}>
          <div className="rounded-xl border border-purple-500/25 bg-[#140e28]/70 p-2.5 text-center">
            <p className="text-[9px] font-black uppercase tracking-wider text-purple-300/70">Kasus</p>
            <p className="mt-0.5 text-sm font-black text-white tabular-nums">
              {progress ? `${progress.current}/${progress.total}` : "—"}
            </p>
          </div>
          {showLives && (
            <div className="rounded-xl border border-purple-500/25 bg-[#140e28]/70 p-2.5 text-center">
              <p className="text-[9px] font-black uppercase tracking-wider text-purple-300/70">Nyawa</p>
              <p className="mt-0.5 text-sm font-black text-rose-300 tabular-nums">{lives}/{maxLives}</p>
            </div>
          )}
          {showCombo && (
            <div className="rounded-xl border border-purple-500/25 bg-[#140e28]/70 p-2.5 text-center">
              <p className="text-[9px] font-black uppercase tracking-wider text-purple-300/70">Combo</p>
              <p className="mt-0.5 text-sm font-black text-amber-300 tabular-nums">x{bestCombo}</p>
            </div>
          )}
        </div>

        <div className="relative flex flex-col gap-2 px-5 pb-5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ffc94a] to-[#f0b429] px-5 py-3 text-sm font-black text-[#251a3d] shadow-[0_6px_20px_rgba(255,201,74,0.35)] transition hover:brightness-110 active:scale-95"
          >
            <Play className="h-4 w-4 fill-current" />
            Lanjutkan Misi
          </button>

          {onOpenMateri && (
            <button
              type="button"
              onClick={onOpenMateri}
              className="flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#21173d] px-5 py-2.5 text-sm font-bold text-purple-100 transition hover:bg-[#2d1f52]"
            >
              <BookOpen className="h-4 w-4 text-[#ffc94a]" />
              Buka Materi Modul
            </button>
          )}

          {onRestart && (
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#21173d] px-5 py-2.5 text-sm font-bold text-purple-100 transition hover:bg-[#2d1f52]"
            >
              <RotateCcw className="h-4 w-4 text-purple-300" />
              Ulangi Sesi Ini
            </button>
          )}

          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="flex items-center justify-center gap-2 rounded-xl border border-purple-500/20 bg-transparent px-5 py-2.5 text-xs font-bold text-purple-300 transition hover:text-white"
            >
              <MapPin className="h-3.5 w-3.5" />
              {exitLabel}
            </button>
          )}

          {audio && (
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-purple-500/25 bg-[#140e28]/70 p-2">
              <button
                type="button"
                onClick={audio.toggleBgm}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                  audio.bgmEnabled ? "bg-purple-600/40 text-[#ffc94a]" : "text-purple-400/70 hover:text-purple-200"
                }`}
              >
                {audio.bgmEnabled ? <Music2 className="h-3.5 w-3.5" /> : <Music className="h-3.5 w-3.5" />}
                Musik
              </button>
              <button
                type="button"
                onClick={audio.toggleSfx}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                  audio.sfxEnabled ? "bg-purple-600/40 text-[#ffc94a]" : "text-purple-400/70 hover:text-purple-200"
                }`}
              >
                {audio.sfxEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                Efek Suara
              </button>
            </div>
          )}

          <p className="mt-1 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-purple-400/70">
            <Keyboard className="h-3 w-3" />
            <span>{keyboardHint}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
