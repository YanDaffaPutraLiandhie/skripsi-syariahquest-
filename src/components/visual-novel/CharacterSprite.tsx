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
  className?: string;
};

export default function CharacterSprite({
  src,
  alt = "Karakter Cerita",
  name,
  position = "center",
  expression = "normal",
  portraitSrc,
  className = "",
}: Props) {
  const posClasses = {
    center: "left-1/2 -translate-x-1/2",
    left:   "left-[8%]",
    right:  "right-[8%]",
  };

  const expressionClasses: Record<Expression, string> = {
    normal:      "",
    smile:       "saturate-[1.08] brightness-[1.03]",
    happy:       "saturate-[1.18] brightness-[1.06]",          // ❌ hapus scale
    sad:         "brightness-[0.78] saturate-[0.65]",
    confused:    "saturate-[0.9]",                              // ❌ hapus rotate
    thinking:    "brightness-[0.96]",                           // ❌ hapus rotate
    surprised:   "brightness-[1.1] contrast-[1.04]",           // ❌ hapus scale
    serious:     "contrast-[1.12] saturate-[0.9]",
    disappointed:"brightness-[0.72] saturate-[0.7]",
  };

  return (
    <div
      className={`absolute bottom-0 ${posClasses[position]} h-full max-h-[760px] max-w-[95%] sm:max-w-[60%] z-10 pointer-events-none flex flex-col items-center justify-end transition-all duration-300 ${className}`}
    >
      {/* Character portrait keeps the facial expression readable at scene scale. */}
      {name && (
        <div className="mb-2 flex items-center gap-2 animate-in fade-in duration-300">
          {portraitSrc && (
            <img
              src={portraitSrc}
              alt=""
              aria-hidden="true"
              data-expression={expression}
              className={`h-10 w-10 shrink-0 rounded-xl border-2 border-[#ffc94a]/70 bg-[#eee8ff] object-contain shadow-lg transition-all duration-300 ${
                expression === "sad" || expression === "disappointed"
                  ? "brightness-[0.78] saturate-[0.7]"
                  : ""
              }`}
            />
          )}
          <div className="rounded-full bg-[#1b1238]/90 border border-[#ffc94a]/60 px-3 py-1 text-[#ffc94a] text-[10px] font-black tracking-wide shadow-xl backdrop-blur-md">
            {name}
          </div>
        </div>
      )}

      {/* Character Sprite Image with Soft Silhouette Ambient Glow */}
      <img
          src={src}
          alt={alt}
          data-expression={expression}
          className={`h-full w-auto max-w-full object-contain object-bottom brightness-[1.08] contrast-[1.05] drop-shadow-[0_8px_24px_rgba(15,8,30,0.70)] transition-[filter] duration-300 ${expressionClasses[expression]}`}
          style={{ imageRendering: "auto" }}
      />
    </div>
  );
}
