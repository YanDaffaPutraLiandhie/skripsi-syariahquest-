"use client";

import React, { useEffect, useState } from "react";
import {
  Trophy,
  Zap,
  Star,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Award,
} from "lucide-react";
import { getPlayerLevel } from "@/lib/game/playerLevel";

export type MissionResultData = {
  score: number;
  passed: boolean;
  passingScore: number;
  correctCount: number;
  totalQuestions: number;
  xpEarned: number;
  eloDelta?: number;
  eloAfter?: number;
  chapterTitle: string;
  mentorName?: string;
  mentorPortraitSrc?: string;
  message: string;
};

type Props = {
  result: MissionResultData;
  xpBefore?: number;
  onContinue: () => void;
  onRetry?: () => void;
  onRemedial?: () => void;
  className?: string;
};

function getStars(score: number) {
  if (score >= 90) return 3;
  if (score >= 75) return 2;
  if (score >= 60) return 1;
  return 0;
}

/** Panel hasil misi bergaya game: bintang, reward, dan notifikasi level up. */
export default function MissionResultPanel({
  result,
  xpBefore = 0,
  onContinue,
  onRetry,
  onRemedial,
  className = "",
}: Props) {
  const stars = result.passed ? Math.max(1, getStars(result.score)) : 0;
  const afterLevel = getPlayerLevel(xpBefore + Math.max(0, result.xpEarned));
  const beforeLevel = getPlayerLevel(xpBefore);
  const [isLevelUpVisible, setIsLevelUpVisible] = useState(false);

  useEffect(() => {
    if (!result.passed || afterLevel.level <= beforeLevel.level) return;
    const timer = setTimeout(() => setIsLevelUpVisible(true), 900);
    return () => clearTimeout(timer);
  }, [afterLevel.level, beforeLevel.level, result.passed]);

  return (
    <div className={`relative w-full ${className}`}>
      {/* Level up ribbon */}
      {isLevelUpVisible && (
        <div className="animate-ribbon mb-3 rounded-2xl border-2 border-[#ffc94a]/70 bg-gradient-to-r from-[#7c4a03] via-[#b9770a] to-[#7c4a03] px-4 py-3 text-center shadow-[0_0_30px_rgba(255,201,74,0.45)]">
          <p className="flex items-center justify-center gap-2 text-sm font-black uppercase tracking-widest text-[#fff3cf]">
            <Sparkles className="h-4 w-4" />
            Level Up! Lv {afterLevel.level} — {afterLevel.title}
            <Sparkles className="h-4 w-4" />
          </p>
        </div>
      )}

      <div
        className={`relative overflow-hidden rounded-3xl border-2 shadow-2xl ${
          result.passed
            ? "border-emerald-400/60 shadow-emerald-900/40"
            : "border-rose-400/50 shadow-rose-900/40"
        }`}
        style={{
          background: "linear-gradient(135deg, #1a0f35 0%, #21173d 60%, #2e1d52 100%)",
        }}
      >
        {/* Header */}
        <div
          className={`relative flex flex-col items-center gap-2 border-b border-purple-500/30 px-5 py-4 ${
            result.passed ? "bg-emerald-900/30" : "bg-rose-900/20"
          }`}
        >
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 shadow-xl ${
              result.passed
                ? "animate-glow-gold border-emerald-300/60 bg-emerald-500/20"
                : "border-rose-400/50 bg-rose-500/20"
            }`}
          >
            {result.passed ? (
              <Trophy className="h-8 w-8 text-[#ffc94a] animate-bounce" />
            ) : (
              <BookOpen className="h-8 w-8 text-rose-300" />
            )}
          </div>

          {/* Bintang */}
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={`h-6 w-6 transition-all duration-500 ${
                  i <= stars
                    ? "animate-combo fill-[#ffc94a] text-[#ffc94a] drop-shadow-[0_0_10px_rgba(255,201,74,0.8)]"
                    : "fill-transparent text-purple-500/40"
                }`}
                style={{ animationDelay: `${i * 140}ms` }}
              />
            ))}
          </div>

          <p className="text-center text-[10px] font-black uppercase tracking-[0.25em] text-purple-300">
            {result.chapterTitle}
          </p>
          <h2 className={`text-2xl font-black ${result.passed ? "text-emerald-300" : "text-rose-300"}`}>
            {result.passed ? "Misi Berhasil!" : "Misi Perlu Diulang"}
          </h2>
        </div>

        {/* Stats */}
        <div className="flex flex-col gap-3 px-5 py-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-purple-500/20 bg-[#140e28]/60 p-3 text-center">
              <p className="text-2xl font-black tabular-nums text-white">
                {result.score}
                <span className="ml-0.5 text-[10px] font-bold text-purple-300">/100</span>
              </p>
              <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">Skor</p>
            </div>
            <div className="rounded-2xl border border-purple-500/20 bg-[#140e28]/60 p-3 text-center">
              <p className="flex items-center justify-center gap-0.5 text-2xl font-black tabular-nums text-[#ffc94a]">
                <Zap className="h-4 w-4 fill-[#ffc94a]" />+{result.xpEarned}
              </p>
              <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">XP</p>
            </div>
            <div className="rounded-2xl border border-purple-500/20 bg-[#140e28]/60 p-3 text-center">
              <p
                className={`flex items-center justify-center gap-0.5 text-2xl font-black tabular-nums ${
                  (result.eloDelta ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {(result.eloDelta ?? 0) >= 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                {(result.eloDelta ?? 0) >= 0 ? "+" : ""}
                {result.eloDelta ?? 0}
              </p>
              <p className="mt-0.5 text-[9px] font-black uppercase tracking-wider text-purple-300/80">Elo</p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-purple-500/20 bg-[#140e28]/40 px-3 py-2 text-[11px] font-bold text-purple-200">
            <span className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-[#ffc94a]" />
              {result.correctCount} dari {result.totalQuestions} kasus tepat
            </span>
            <span className="text-purple-300/80">Lulus ≥ {result.passingScore}%</span>
          </div>

          {/* Mentor message */}
          <div className="flex items-start gap-3 rounded-2xl border border-purple-500/20 bg-[#140e28]/40 p-3">
            {result.mentorPortraitSrc && (
              <img
                src={result.mentorPortraitSrc}
                alt=""
                aria-hidden="true"
                className={`h-10 w-10 shrink-0 rounded-xl border-2 border-[#ffc94a]/60 bg-[#eee8ff] object-contain ${
                  result.passed ? "" : "brightness-[0.8] saturate-[0.7]"
                }`}
              />
            )}
            <div className="min-w-0">
              <p className="mb-0.5 text-[11px] font-black text-[#ffc94a]">{result.mentorName || "Aisyah"}</p>
              <p className="text-xs leading-relaxed text-purple-100">{result.message}</p>
            </div>
          </div>

          {/* Tombol aksi */}
          <div className="flex flex-col gap-2 sm:flex-row">
            {result.passed ? (
              <button
                type="button"
                onClick={onContinue}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                Lanjutkan Petualangan
                <ArrowRight className="h-4 w-4 text-[#ffc94a]" />
              </button>
            ) : (
              <>
                {onRemedial && (
                  <button
                    type="button"
                    onClick={onRemedial}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-3 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
                  >
                    <BookOpen className="h-4 w-4" />
                    Materi Penguatan
                  </button>
                )}
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#21173d] px-5 py-3 text-sm font-black text-white transition hover:bg-[#2d1f52] active:scale-95"
                  >
                    <RotateCcw className="h-4 w-4 text-purple-300" />
                    Ulangi Misi
                  </button>
                )}
              </>
            )}
          </div>

          {result.passed && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-purple-300 transition hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Mainkan ulang untuk skor lebih tinggi
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
