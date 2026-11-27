"use client";

import React from "react";
import { Clock, Zap, ArrowRight, Lock } from "lucide-react";

export type MissionStatus = "available" | "in-progress" | "completed" | "locked";

type Props = {
  tag: string; // e.g. "BAB 01 · TERSEDIA"
  title: string;
  description: string;
  duration?: string; // e.g. "5 menit"
  xpReward?: number; // e.g. 50
  status?: MissionStatus;
  artEmoji?: string;
  artBgGradient?: string;
  onAction?: () => void;
  actionLabel?: string;
  className?: string;
};

export default function MissionCard({
  tag,
  title,
  description,
  duration = "5-8 menit",
  xpReward = 50,
  status = "available",
  artEmoji = "📚",
  artBgGradient = "from-[#3a2a6b] to-[#6b4a1f]",
  onAction,
  actionLabel = "Mulai Cerita",
  className = "",
}: Props) {
  const isLocked = status === "locked";
  const isCompleted = status === "completed";

  return (
    <article
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-purple-500/30 bg-[#181133]/85 shadow-[0_8px_25px_rgba(8,4,18,0.45)] transition-all hover:border-[#ffc94a]/50 hover:shadow-[0_10px_30px_rgba(255,201,74,0.15)] ${className}`}
    >
      <div>
        {/* Art Banner */}
        <div
          className={`flex h-28 items-center justify-center bg-gradient-to-br text-4xl transition-transform hover:scale-[1.02] sm:h-32 sm:text-5xl ${artBgGradient}`}
        >
          {artEmoji}
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5">
          <span
            className={`text-[10px] font-black uppercase tracking-wider ${
              isLocked
                ? "text-purple-400/60"
                : isCompleted
                  ? "text-emerald-300"
                  : "text-[#ffc94a]"
            }`}
          >
            {tag}
          </span>

          <h3 className="mt-1.5 line-clamp-1 text-sm font-black text-white sm:text-base">
            {title}
          </h3>

          <p className="mt-1 line-clamp-2 min-h-[34px] text-xs leading-relaxed text-purple-300/70">
            {description}
          </p>

          {/* Foot Specs */}
          <div className="mt-4 flex items-center justify-between border-t border-purple-500/20 pt-3 text-xs font-bold text-purple-300/80">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-purple-400" />
              <span>{duration}</span>
            </span>

            <span className="inline-flex items-center gap-1 font-black text-[#ffc94a]">
              <Zap className="h-3.5 w-3.5 fill-[#ffc94a] text-[#ffc94a]" />
              <span>+{xpReward} XP</span>
            </span>
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="p-4 pt-0 sm:p-5 sm:pt-0">
        {isLocked ? (
          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-purple-500/25 bg-purple-950/40 px-4 py-2.5 text-xs font-black text-purple-400/70"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Terkunci</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow-md transition-all active:scale-95 ${
              isCompleted
                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                : "bg-gradient-to-r from-[#5740a0] to-[#7858ca] text-white hover:brightness-110"
            }`}
          >
            <span>{isCompleted ? "Tinjau Kembali" : actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#ffc94a]" />
          </button>
        )}
      </div>
    </article>
  );
}
