"use client";

import React from "react";
import { CheckCircle2, XCircle, ChevronRight } from "lucide-react";

type Props = {
  indexLetter: string; // "A", "B", "C", etc.
  text: string;
  onClick: () => void;
  isSelected?: boolean;
  disabled?: boolean;
  variant?: "default" | "correct" | "incorrect";
  className?: string;
};

export default function ChoiceButton({
  indexLetter,
  text,
  onClick,
  isSelected = false,
  disabled = false,
  variant = "default",
  className = "",
}: Props) {
  let cardStyles = "border-purple-500/30 bg-[#181133]/90 text-purple-100 hover:border-[#ffc94a]/60 hover:bg-[#241748] hover:shadow-md";
  let badgeStyles = "bg-purple-500/20 text-[#ffc94a] border border-purple-500/40";

  if (variant === "correct") {
    cardStyles = "border-emerald-500 bg-emerald-500/15 text-emerald-100 font-black ring-2 ring-emerald-400/60 shadow-emerald-500/20 shadow-lg";
    badgeStyles = "bg-emerald-600 text-white border-emerald-400";
  } else if (variant === "incorrect") {
    cardStyles = "border-rose-500 bg-rose-500/15 text-rose-100 ring-2 ring-rose-400/40 shadow-rose-500/20 shadow-lg";
    badgeStyles = "bg-rose-500 text-white border-rose-400";
  } else if (isSelected) {
    cardStyles = "border-[#7858ca] bg-gradient-to-r from-[#241748] to-[#2d1f52] text-white ring-2 ring-[#7858ca] shadow-purple-500/25 shadow-lg scale-[1.01]";
    badgeStyles = "bg-gradient-to-br from-[#5740a0] to-[#7858ca] text-white border-[#ffc94a]";
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Pilihan ${indexLetter}: ${text}`}
      className={`group flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffc94a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#21173d] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:p-4 ${cardStyles} ${className}`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black shadow-sm transition-all sm:text-sm ${badgeStyles}`}
        >
          {indexLetter}
        </span>
        <span className="line-clamp-2 text-xs font-bold leading-snug sm:text-sm">
          {text}
        </span>
      </div>

      <div className="ml-2 shrink-0">
        {variant === "correct" ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
        ) : variant === "incorrect" ? (
          <XCircle className="h-5 w-5 text-rose-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-purple-400 transition-all group-hover:translate-x-0.5 group-hover:text-[#ffc94a]" />
        )}
      </div>
    </button>
  );
}
