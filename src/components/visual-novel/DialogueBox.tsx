"use client";

import React from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type { Expression } from "@/lib/game/characterRegistry";

type Props = {
  speaker: string;
  speakerPortrait?: string;
  speakerExpression?: Expression;
  text: string;
  counter?: string; // e.g. "01 / 03"
  isFinal?: boolean;
  nextLabel?: string;
  onNext?: () => void;
  showNextButton?: boolean;
  className?: string;
};

export default function DialogueBox({
  speaker,
  speakerPortrait,
  speakerExpression = "normal",
  text,
  counter,
  isFinal = false,
  nextLabel,
  onNext,
  showNextButton = true,
  className = "",
}: Props) {
  const defaultLabel = isFinal ? "Selesaikan Bab" : "Lanjutkan";
  const portraitExpressionClasses: Record<Expression, string> = {
    normal: "",
    smile: "saturate-[1.15] brightness-[1.05]",
    happy: "scale-[1.08] saturate-[1.2] brightness-[1.08]",
    sad: "brightness-[0.72] saturate-[0.65]",
    confused: "-rotate-2 saturate-[0.85]",
    thinking: "rotate-2 brightness-[0.9]",
    surprised: "scale-[1.08] brightness-[1.15] contrast-[1.08]",
    serious: "contrast-[1.15] saturate-[0.8]",
    disappointed: "brightness-[0.65] saturate-[0.6]",
  };

  return (
    <div
      className={`relative z-20 w-full rounded-xl sm:rounded-2xl border-2 border-purple-500/50 bg-[#0d0820]/88 backdrop-blur-xl shadow-[0_8px_24px_rgba(18,10,38,0.6)] overflow-hidden ${className}`}
    >
      {/* Speaker bar — tanpa foto portrait */}
      <div className="flex items-center gap-2 bg-gradient-to-r from-[#5740a0] via-[#6a49b8] to-[#7858ca] border-b border-[#ffc94a]/40 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-[#ffc94a]" />
          <span className="text-xs sm:text-sm font-black tracking-wide text-white">{speaker}</span>
        </div>
        {counter && (
          <div className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#ffffff]/15 text-[10px] font-black text-[#ffc94a]">
            {counter}
          </div>
        )}
      </div>

      {/* Dialogue text — putih, mudah dibaca di atas background gelap */}
      <div className="px-3 pt-2.5 pb-2 sm:px-4 sm:pt-3">
        <p
          aria-live="polite"
          className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-line text-white drop-shadow-sm"
        >
          {text}
        </p>
      </div>

      {/* Footer: next button */}
      {showNextButton && onNext && (
        <div className="px-3 pb-2.5 sm:px-4 flex justify-end">
          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5740a0] via-[#6649b8] to-[#7858ca] px-5 py-2 text-xs font-black text-white shadow-lg transition-all hover:from-[#483387] hover:to-[#6345b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffc94a] active:scale-95 cursor-pointer group"
          >
            <span>{nextLabel || defaultLabel}</span>
            {isFinal ? (
              <Check className="w-3.5 h-3.5 text-[#ffc94a] stroke-[3]" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-[#ffc94a] stroke-[3] group-hover:translate-x-1 transition-transform" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
