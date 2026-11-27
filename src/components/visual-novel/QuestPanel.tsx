"use client";

import React from "react";
import { CheckCircle2, ScrollText, Sparkles, Trophy } from "lucide-react";

export type QuestObjective = {
  id: string;
  title: string;
  isCompleted: boolean;
  reward?: string;
};

type Props = {
  title?: string;
  subtitle?: string;
  objectives: QuestObjective[];
  className?: string;
};

export default function QuestPanel({
  title = "Jurnal Objektif & Misi",
  subtitle = "Selesaikan target pembelajaran untuk membuka area berikutnya",
  objectives,
  className = "",
}: Props) {
  const completedCount = objectives.filter((o) => o.isCompleted).length;
  const progress = objectives.length > 0 ? Math.round((completedCount / objectives.length) * 100) : 0;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-purple-500/30 bg-[#181133]/90 p-5 text-purple-100 shadow-[0_10px_30px_rgba(8,4,18,0.5)] ${className}`}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#ffc94a]/10 blur-3xl" />

      <div className="relative border-b border-purple-500/25 pb-4">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#ffc94a]">
          <Sparkles className="h-3 w-3" />
          <span>Jurnal Misi</span>
        </div>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-black text-white">{title}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-purple-300/70">{subtitle}</p>
          </div>
          <span className="shrink-0 rounded-full border border-[#ffc94a]/40 bg-[#ffc94a]/12 px-3 py-1 text-[11px] font-black text-[#ffc94a]">
            {completedCount} / {objectives.length} · {progress}%
          </span>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-purple-500/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] transition-all duration-500"
            style={{ width: `${Math.max(3, progress)}%` }}
          />
        </div>
      </div>

      <ol className="relative mt-4 space-y-2.5">
        {objectives.map((obj, index) => (
          <li
            key={obj.id}
            className={`flex items-start justify-between gap-3 rounded-2xl border p-3 transition-colors ${
              obj.isCompleted
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-purple-500/25 bg-[#1b1238] hover:border-purple-400/50"
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                  obj.isCompleted
                    ? "bg-emerald-500 text-white"
                    : "border border-purple-500/40 bg-purple-500/15 text-purple-300"
                }`}
              >
                {obj.isCompleted ? <CheckCircle2 className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-bold leading-snug ${
                    obj.isCompleted ? "text-emerald-100 line-through opacity-80" : "text-purple-100"
                  }`}
                >
                  {obj.title}
                </p>
                {obj.reward && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#ffc94a]/30 bg-[#ffc94a]/10 px-2 py-0.5 text-[10px] font-black text-[#ffc94a]">
                    <Trophy className="h-2.5 w-2.5" />
                    {obj.reward}
                  </span>
                )}
              </div>
            </div>

            {obj.isCompleted && (
              <span className="shrink-0 text-[10px] font-black uppercase tracking-wide text-emerald-300">
                Selesai
              </span>
            )}
          </li>
        ))}
      </ol>

      {objectives.length === 0 && (
        <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/30 py-6 text-xs font-bold text-purple-400">
          <ScrollText className="h-4 w-4" />
          Belum ada misi tercatat.
        </p>
      )}
    </div>
  );
}
