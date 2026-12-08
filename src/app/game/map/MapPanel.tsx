"use client";

import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  MapPin,
  MessageSquareQuote,
  ScrollText,
  Zap,
} from "lucide-react";

type Props = {
  /** Ringkasan panduan cerita: bab berikutnya yang harus dibuka. */
  story: {
    chapterTitle: string;
    summary: string;
    locationName: string;
    /** true bila cerita masih berjalan (belum tamat). */
    hasNextModule: boolean;
  };
  /** false saat daftar modul masih dimuat / belum ada modul aktif. */
  hasActiveModules: boolean;
  isLoading: boolean;
  mentor: { avatar?: string; name?: string } | null;
  onOpenBriefing: () => void;
  onPrimaryAction: () => void;
};

/**
 * Panel panduan cerita mengambang yang ringkas agar peta tetap luas:
 * bisa diciutkan jadi satu baris kecil kapan saja.
 */
export default function MapPanel({
  story,
  hasActiveModules,
  isLoading,
  mentor,
  onOpenBriefing,
  onPrimaryAction,
}: Props) {
  const [minimized, setMinimized] = useState(false);

  if (!hasActiveModules || isLoading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-purple-300/85 sm:text-[11px]">
        <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#ffc94a]" />
        {isLoading
          ? "Menyiapkan peta petualangan..."
          : "Belum ada modul aktif dari dosen. Panduan cerita muncul di sini begitu modul dibuka."}
      </div>
    );
  }

  if (minimized) {
    return (
      <div className="flex items-center gap-2 px-2.5 py-2">
        <img
          src={mentor?.avatar || "/game/npc-1.png"}
          alt={mentor?.name ?? "Mentor"}
          className="h-7 w-7 shrink-0 rounded-lg border border-[#ffc94a]/70 bg-[#2b1f4d] object-cover object-top"
        />
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="min-w-0 flex-1 text-left"
        >
          <p className="truncate text-[10px] font-black text-[#ffc94a]">{story.chapterTitle}</p>
          <p className="truncate text-[10px] font-semibold text-purple-200/85">
            Tujuan: {story.locationName}
          </p>
        </button>
        <button
          type="button"
          onClick={onPrimaryAction}
          className="flex shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-2.5 py-1.5 text-[10px] font-black text-[#251a3d] transition hover:brightness-110"
        >
          <Zap className="h-3 w-3 fill-current" />
          <span>Lanjut</span>
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Perluas panduan cerita"
          title="Perluas panduan cerita"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-400/30 bg-[#150f2c]/80 text-purple-200 transition hover:text-white"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden px-3 py-2 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-3.5 sm:py-2 [@media(max-height:540px)]:py-1.5">
      <div className="pointer-events-none absolute -right-10 -top-14 h-32 w-32 rounded-full bg-[#ffc94a]/10 blur-2xl" />

      <div className="relative flex min-w-0 flex-1 items-center gap-2.5">
        <span className="relative shrink-0">
          <img
            src={mentor?.avatar || "/game/npc-1.png"}
            alt={mentor?.name ?? "Mentor"}
            className="h-9 w-9 rounded-xl border-2 border-[#ffc94a]/70 bg-[#2b1f4d] object-cover object-top [@media(max-height:540px)]:h-8 [@media(max-height:540px)]:w-8"
          />
          <span className="absolute -bottom-1 left-1/2 hidden -translate-x-1/2 rounded-full border border-[#ffc94a] bg-[#1b1238] px-1 text-[6px] font-black uppercase tracking-wider text-[#ffc94a] lg:inline-block [@media(max-height:540px)]:!hidden">
            Kisah
          </span>
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex shrink-0 items-center gap-1 text-[8px] font-black uppercase tracking-widest text-[#ffc94a] sm:text-[9px]">
              <MessageSquareQuote className="h-3 w-3" />
              Panduan Cerita
            </span>
            <span className="truncate rounded-full border border-purple-400/30 bg-[#7858ca]/30 px-1.5 py-0.5 text-[8px] font-bold text-[#d8c7ff] sm:text-[9px]">
              {story.chapterTitle}
            </span>
            <span className="hidden items-center gap-1 truncate text-[10px] font-bold text-purple-300/80 md:flex [@media(max-height:540px)]:hidden">
              <MapPin className="h-2.5 w-2.5 shrink-0 text-[#ffc94a]" />
              <span className="truncate">Tujuan: {story.locationName}</span>
            </span>
          </div>

          <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug text-purple-100/90 sm:line-clamp-1 [@media(max-height:540px)]:text-[10px]">
            {story.summary}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:hidden">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Perkecil panduan cerita"
            title="Perkecil panduan cerita"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-400/30 bg-[#150f2c]/80 text-purple-200 transition hover:text-white"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenBriefing}
            aria-label="Mainkan cerita"
            title="Mainkan cerita"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-400/40 bg-[#150f2c]/90 text-[#ffc94a] transition hover:border-[#ffc94a]/60 hover:bg-[#1c1438]"
          >
            <ScrollText className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 flex shrink-0 items-center gap-1.5 sm:mt-0">
        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Perkecil panduan cerita"
          title="Perkecil panduan cerita"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-400/30 bg-[#150f2c]/80 text-purple-200 transition hover:text-white sm:flex [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenBriefing}
          aria-label="Mainkan cerita"
          title="Mainkan cerita"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-purple-400/40 bg-[#150f2c]/90 text-[#ffc94a] transition hover:border-[#ffc94a]/60 hover:bg-[#1c1438] sm:flex [@media(max-height:540px)]:h-7 [@media(max-height:540px)]:w-7"
        >
          <ScrollText className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onPrimaryAction}
          className="group relative flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#ffc94a] via-[#fbd36e] to-[#ffc94a] px-3 py-1.5 text-xs font-black text-[#251a3d] shadow-[0_0_18px_rgba(255,201,74,0.3)] transition hover:brightness-110 active:scale-[0.99] sm:w-auto sm:px-3.5 sm:py-2 [@media(max-height:540px)]:py-1.5 [@media(max-height:540px)]:text-[11px]"
        >
          <Zap className="h-3.5 w-3.5 shrink-0 fill-current" />
          <span className="truncate">
            {story.hasNextModule ? `Lanjut ke ${story.locationName}` : "Buka Arena"}
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 stroke-[3] transition group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
