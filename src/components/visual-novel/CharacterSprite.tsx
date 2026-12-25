"use client";

import React from "react";
import type { Expression } from "@/lib/game/characterRegistry";

type Props = {
  src: string;
  alt?: string;
  name?: string;
  position?: "center" | "left" | "right";
  expression?: Expression;
  portraitSrc?: string;
  framing?: "full" | "half";
  spotlight?: "active" | "dim" | "neutral";
  className?: string;
};

export default function CharacterSprite({
  src,
  alt = "Karakter Cerita",
  name,
  position = "center",
  expression = "normal",
  portraitSrc,
  framing = "full",
  spotlight = "neutral",
  className = "",
}: Props) {
  const isHalfBody = framing === "half";

  const posClasses = isHalfBody
    ? {
        center: "left-1/2 w-[78%] -translate-x-1/2 sm:w-[54%] lg:w-[46%]",
        left: "left-[1%] w-[48%] sm:left-[3%] sm:w-[44%] lg:left-[5%] lg:w-[42%]",
        right: "right-[1%] w-[48%] sm:right-[3%] sm:w-[44%] lg:right-[5%] lg:w-[42%]",
      }
    : {
        center: "left-1/2 -translate-x-1/2",
        left: "left-[6%]",
        right: "right-[6%]",
      };

  const spotlightContainerClasses =
    spotlight === "active"
      ? "z-20 opacity-100 scale-[1.04] sm:scale-[1.05]"
      : spotlight === "dim"
        ? "z-10 opacity-100 scale-[0.94]"
        : "z-10 opacity-100 scale-100";

  const spotlightFilterClasses =
    spotlight === "active"
      ? "brightness-[1.08] contrast-[1.06] drop-shadow-[0_10px_28px_rgba(255,201,74,0.28)]"
      : spotlight === "dim"
        ? "brightness-[0.76] saturate-[0.72] drop-shadow-[0_6px_16px_rgba(10,5,25,0.6)]"
        : "brightness-[1.05] contrast-[1.04] drop-shadow-[0_8px_24px_rgba(15,8,30,0.70)]";

  const expressionClasses: Record<Expression, string> = {
    normal:      "",
    smile:       "saturate-[1.08] brightness-[1.03]",
    happy:       "saturate-[1.18] brightness-[1.06]",
    sad:         "brightness-[0.78] saturate-[0.65]",
    confused:    "saturate-[0.9]",
    thinking:    "brightness-[0.96]",
    surprised:   "brightness-[1.1] contrast-[1.04]",
    serious:     "contrast-[1.12] saturate-[0.9]",
    disappointed:"brightness-[0.72] saturate-[0.7]",
  };

  return (
    <div
      className={`absolute bottom-0 ${posClasses[position]} h-full ${
        isHalfBody ? "pt-2 sm:pt-3 [@media(max-height:540px)]:pt-0" : "max-h-[760px] max-w-[95%] sm:max-w-[60%]"
      } pointer-events-none flex origin-bottom flex-col items-center justify-end transition-all duration-300 ${spotlightContainerClasses} ${className}`}
    >
      {/* Sorotan lembut di belakang karakter yang sedang berbicara */}
      {spotlight === "active" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[12%] top-[6%] bottom-[12%] rounded-full bg-[radial-gradient(circle,rgba(255,201,74,0.22)_0%,rgba(120,88,202,0.12)_48%,transparent_72%)] blur-xl"
        />
      )}

      {/* Character Sprite Image — setengah badan ke atas (pinggang ke atas) */}
      {isHalfBody ? (
        <div className="vn-character-half-frame relative flex h-[min(46dvh,380px)] max-h-full w-[145%] items-start justify-center overflow-hidden sm:h-[min(52dvh,430px)] sm:w-[140%] lg:h-[min(56dvh,460px)] [@media(max-height:540px)]:h-[min(62dvh,240px)]">
          <img
            src={src}
            alt={alt}
            data-expression={expression}
            fetchPriority={spotlight === "active" ? "high" : "auto"}
            className={`vn-character-half-image h-[195%] w-auto max-w-none transition-[filter] duration-300 [@media(max-height:540px)]:h-[205%] ${spotlightFilterClasses} ${expressionClasses[expression]}`}
            style={{ imageRendering: "auto" }}
          />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          data-expression={expression}
          className={`h-full w-auto max-w-full object-contain object-bottom transition-[filter] duration-300 ${spotlightFilterClasses} ${expressionClasses[expression]}`}
          style={{ imageRendering: "auto" }}
        />
      )}

      {/* Name badge removed - now rendered in VnDialogCard header */}
      {/* The name prop is kept for potential future use but not rendered here */}
    </div>
  );
}
