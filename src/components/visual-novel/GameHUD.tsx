"use client";

import React, { useEffect, useRef, useState } from "react";
import { Coins, Heart, Pause, Zap, Volume2, VolumeX, Music, Music2, Sparkles } from "lucide-react";
import { getPlayerLevel } from "@/lib/game/playerLevel";

type Props = {
  totalXp: number;
  koin?: number;
  lives?: number;
  maxLives?: number;
  combo?: number;
  bestCombo?: number;
  missionLabel?: string;
  chapterLabel?: string;
  progress?: { current: number; total: number };
  onPause?: () => void;
  audio?: {
    bgmEnabled: boolean;
    sfxEnabled: boolean;
    toggleBgm: () => void;
    toggleSfx: () => void;
  };
  className?: string;
};

/** Angka XP yang beranimasi naik menuju nilai baru. */
function useAnimatedNumber(target: number, duration = 550) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const from = fromRef.current;
    if (from === target) return;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      fromRef.current = target;
    };
  }, [target, duration]);

  return value;
}

export default function GameHUD({
  totalXp,
  koin = 0,
  lives = 3,
  maxLives = 3,
  combo = 0,
  bestCombo = 0,
  missionLabel,
  chapterLabel,
  progress,
  onPause,
  audio,
  className = "",
}: Props) {
  const shownXp = useAnimatedNumber(totalXp);
  const info = getPlayerLevel(shownXp);
  const progressPercent = progress && progress.total > 0
    ? Math.min(100, Math.round((progress.current / progress.total) * 100))
    : 0;

  // Deteksi kenaikan level untuk animasi "LEVEL UP".
  const prevLevelRef = useRef(info.level);
  const [levelUpLevel, setLevelUpLevel] = useState<number | null>(null);

  useEffect(() => {
    if (info.level > prevLevelRef.current) {
      setLevelUpLevel(info.level);
      const timer = setTimeout(() => setLevelUpLevel(null), 2600);
      prevLevelRef.current = info.level;
      return () => clearTimeout(timer);
    }
    prevLevelRef.current = info.level;
    return undefined;
  }, [info.level]);

  return (
    <div className={`w-full ${className}`}>
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        {/* Badge LEVEL UP melayang */}
        {levelUpLevel !== null && (
          <div
            role="status"
            className="animate-ribbon fixed left-1/2 top-16 z-[10060] -translate-x-1/2 rounded-2xl border-2 border-[#ffc94a]/80 bg-gradient-to-r from-[#7c4a03] via-[#b9770a] to-[#7c4a03] px-5 py-2 text-center shadow-[0_0_40px_rgba(255,201,74,0.6)]"
          >
            <span className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-[#fff3cf]">
              <Sparkles className="h-4 w-4" />
              Level Up! Lv {levelUpLevel}
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
        )}
        {/* Level + XP bar */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl border border-purple-400/30 bg-[#1b1238]/85 px-2.5 py-1.5 shadow-[0_4px_18px_rgba(10,5,25,0.45)] backdrop-blur-md sm:px-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#ffc94a] via-[#f7b733] to-[#d99a1e] text-sm font-black text-[#2a1c0a] shadow-[0_0_14px_rgba(255,201,74,0.45)]">
            {info.level}
            <span className="absolute -bottom-1 rounded-full border border-[#ffc94a]/70 bg-[#1b1238] px-1 text-[7px] font-black uppercase tracking-wider text-[#ffc94a]">
              Lv
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[10px] font-black uppercase tracking-wider text-[#ffc94a] sm:text-[11px]">
                {info.title}
              </span>
              <span className="shrink-0 text-[10px] font-bold tabular-nums text-purple-200/80">
                {shownXp.toLocaleString("id-ID")} XP
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Progres XP level"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={info.percent}
              className="relative mt-1 h-2 overflow-hidden rounded-full border border-white/10 bg-slate-950/80"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#a78bfa] to-[#ffc94a] transition-all duration-700"
                style={{ width: `${Math.max(4, info.percent)}%` }}
              />
            </div>
            <span className="mt-0.5 block text-[9px] font-bold text-purple-300/70">
              {info.xpToNext} XP lagi menuju {info.nextTitle}
            </span>
          </div>
        </div>

        {/* Nyawa */}
        {maxLives > 0 && (
          <div className="flex items-center gap-1 rounded-2xl border border-rose-400/30 bg-[#1b1238]/85 px-2.5 py-2 shadow-md backdrop-blur-md">
            {Array.from({ length: maxLives }).map((_, idx) => (
              <Heart
                key={idx}
                aria-hidden="true"
                className={`h-4 w-4 transition-all duration-300 ${
                  idx < lives
                    ? "fill-rose-500 text-rose-400 drop-shadow-[0_0_6px_rgba(244,63,94,0.8)]"
                    : "fill-transparent text-purple-500/40"
                }`}
              />
            ))}
            <span className="sr-only">{lives} dari {maxLives} nyawa tersisa</span>
          </div>
        )}

        {/* Koin */}
        <div className="hidden items-center gap-1.5 rounded-2xl border border-amber-400/30 bg-[#1b1238]/85 px-2.5 py-2 text-xs font-black text-amber-300 shadow-md backdrop-blur-md sm:flex">
          <Coins className="h-3.5 w-3.5 text-amber-400" />
          <span className="tabular-nums">{typeof koin === "number" ? koin.toLocaleString("id-ID") : koin}</span>
        </div>

        {/* Combo */}
        {combo >= 2 && (
          <div className="animate-combo flex items-center gap-1 rounded-2xl border border-[#ffc94a]/60 bg-gradient-to-r from-[#7c2d12]/80 to-[#b45309]/80 px-2.5 py-2 text-xs font-black text-[#ffe6a3] shadow-[0_0_18px_rgba(251,146,60,0.55)]">
            <Zap className="h-3.5 w-3.5 fill-[#ffc94a] text-[#ffc94a]" />
            <span className="tabular-nums">x{combo}</span>
            <span className="hidden text-[9px] font-bold uppercase tracking-wider opacity-80 sm:inline">combo</span>
          </div>
        )}

        {/* Kontrol audio + pause */}
        <div className="flex items-center gap-1">
          {audio && (
            <>
              <button
                type="button"
                onClick={audio.toggleBgm}
                aria-label={audio.bgmEnabled ? "Matikan musik latar" : "Nyalakan musik latar"}
                title={audio.bgmEnabled ? "Musik latar: aktif" : "Musik latar: mati"}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                  audio.bgmEnabled
                    ? "border-purple-400/40 bg-[#1b1238]/85 text-[#ffc94a] hover:bg-purple-800/60"
                    : "border-purple-900/50 bg-[#141028]/85 text-purple-500/60 hover:text-purple-300"
                }`}
              >
                {audio.bgmEnabled ? <Music2 className="h-4 w-4" /> : <Music className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={audio.toggleSfx}
                aria-label={audio.sfxEnabled ? "Matikan efek suara" : "Nyalakan efek suara"}
                title={audio.sfxEnabled ? "Efek suara: aktif" : "Efek suara: mati"}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                  audio.sfxEnabled
                    ? "border-purple-400/40 bg-[#1b1238]/85 text-[#ffc94a] hover:bg-purple-800/60"
                    : "border-purple-900/50 bg-[#141028]/85 text-purple-500/60 hover:text-purple-300"
                }`}
              >
                {audio.sfxEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </>
          )}
          {onPause && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Jeda permainan"
              title="Jeda (Esc)"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-purple-400/40 bg-[#1b1238]/85 text-purple-100 transition hover:bg-purple-700/60"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mission strip + progress kasus */}
      {(missionLabel || chapterLabel || progress) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-purple-500/25 bg-[#15102e]/80 px-3 py-2 backdrop-blur-md">
          {chapterLabel && (
            <span className="rounded-lg bg-[#ffc94a]/15 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#ffc94a]">
              {chapterLabel}
            </span>
          )}
          {missionLabel && (
            <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-purple-100">
              {missionLabel}
            </span>
          )}
          {progress && progress.total > 0 && (
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-950/80 sm:w-24">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[10px] font-black tabular-nums text-purple-200">
                {progress.current}/{progress.total}
              </span>
            </div>
          )}
          {bestCombo > 1 && (
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-amber-300/80">
              rekor x{bestCombo}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
