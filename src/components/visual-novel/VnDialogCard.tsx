"use client";

import React from "react";
import { Sparkles } from "lucide-react";

type Props = {
  speaker: string;
  speakerPortrait?: string;
  speakerClassName?: string;
  headerIcon?: React.ReactNode;
  headerBadge?: React.ReactNode;
  stepCount?: number;
  activeStep?: number;
  headerRight?: React.ReactNode;
  topSlot?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  hintText?: string;
  maxWidthClass?: string;
  bodyClassName?: string;
  children: React.ReactNode;
};

/**
 * Kartu dialog Visual Novel terpadu yang dipakai bersama oleh
 * StoryBriefing (bridging peta) dan VisualNovelGame (kuis modul).
 */
export default function VnDialogCard({
  speaker,
  speakerPortrait,
  speakerClassName = "",
  headerIcon,
  headerBadge,
  stepCount = 0,
  activeStep = 0,
  headerRight,
  topSlot,
  footerLeft,
  footerRight,
  hintText,
  maxWidthClass = "max-w-4xl",
  bodyClassName = "",
  children,
}: Props) {
  const hasFooter = Boolean(footerLeft || footerRight);

  return (
    <div
      className={`pointer-events-auto relative z-20 mx-auto w-full shrink-0 px-3 pb-[calc(1rem_+_env(safe-area-inset-bottom))] sm:px-5 sm:pb-[calc(1.25rem_+_env(safe-area-inset-bottom))] [@media(max-height:540px)]:px-2 [@media(max-height:540px)]:pb-[calc(0.35rem_+_env(safe-area-inset-bottom))] ${maxWidthClass}`}
    >
      {topSlot && <div className="mb-2 [@media(max-height:540px)]:mb-1">{topSlot}</div>}

      <div className="overflow-hidden rounded-3xl bg-[#0d0820]/95 shadow-[0_16px_48px_rgba(10,5,25,0.7)] backdrop-blur-xl [@media(max-height:540px)]:rounded-2xl">
        {/* Bar pembicara */}
        <div className="flex flex-wrap items-center gap-2 bg-gradient-to-r from-[#5740a0] via-[#6a49b8] to-[#7858ca] px-3 py-2 sm:px-4 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:py-1">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {speakerPortrait ? (
              <img
                src={speakerPortrait}
                alt=""
                aria-hidden="true"
                className="h-7 w-7 shrink-0 rounded-lg border border-[#ffc94a]/60 bg-[#eee8ff] object-contain sm:h-8 sm:w-8"
              />
            ) : (
              headerIcon ?? <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
            )}
            <span className={`truncate text-xs font-black tracking-wide text-white sm:text-sm ${speakerClassName}`}>
              {speaker}
            </span>
            {headerBadge}
          </div>

          {(headerRight || stepCount > 0) && (
            <div className="ml-auto flex shrink-0 items-center gap-2">
              {headerRight}
              {stepCount > 0 && (
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: stepCount }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeStep
                          ? "w-5 bg-[#ffc94a]"
                          : idx < activeStep
                            ? "w-1.5 bg-[#ffc94a]/60"
                            : "w-1.5 bg-white/25"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Isi dialog / pertanyaan */}
        <div
          className={`no-scrollbar px-3 pt-3 sm:px-5 sm:pt-3.5 [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:pt-1.5 ${hasFooter ? "" : "pb-3 sm:pb-4 [@media(max-height:540px)]:pb-1.5"} ${bodyClassName}`}
        >
          {children}
        </div>

        {/* Bar aksi bawah */}
        {hasFooter && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3 pt-2 sm:px-5 sm:pb-3.5 [@media(max-width:639px)]:items-stretch [@media(max-height:540px)]:px-3 [@media(max-height:540px)]:pb-1.5 [@media(max-height:540px)]:pt-1">
            {footerLeft && <div className="min-w-0 [@media(max-width:639px)]:w-full">{footerLeft}</div>}
            {footerRight && <div className="ml-auto flex items-center gap-2 [@media(max-width:639px)]:ml-auto">{footerRight}</div>}
          </div>
        )}
      </div>

      {hintText && (
        <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-widest text-purple-400/60 [@media(max-height:540px)]:hidden">
          {hintText}
        </p>
      )}
    </div>
  );
}
